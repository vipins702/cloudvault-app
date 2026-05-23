import { Storage } from './storage';
import { BACKEND_URL } from './constants';

export interface TransferTask {
  id: string;
  fileId: string;
  fileName: string;
  fileSize?: number;
  sourceProvider: string;
  targetProvider: string;
  status: 'pending' | 'uploading' | 'paused' | 'done' | 'failed';
  error?: string;
  progress: number; // 0 to 100
  folder?: string;
}

type QueueListener = (queue: TransferTask[]) => void;

class QueueManagerService {
  private queue: TransferTask[] = [];
  private isProcessing = false;
  private isPaused = false;
  private listeners: Set<QueueListener> = new Set();
  private checkInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.loadQueue();
  }

  // Load persisted queue from SecureStore/Storage
  private async loadQueue() {
    try {
      const persisted = await Storage.getItem('transfer_queue');
      if (persisted) {
        this.queue = JSON.parse(persisted);
        // Reset any stuck "uploading" states to "pending" on boot
        this.queue = this.queue.map(t => 
          t.status === 'uploading' ? { ...t, status: 'pending', progress: 0 } : t
        );
        this.notifyListeners();
      }
    } catch (e) {
      console.error('[QueueManager] Failed to load queue:', e);
    }
  }

  // Persist current queue state
  private async saveQueue() {
    try {
      await Storage.setItem('transfer_queue', JSON.stringify(this.queue));
    } catch (e) {
      console.error('[QueueManager] Failed to save queue:', e);
    }
  }

  // Add tasks to queue
  public async addToQueue(tasks: TransferTask[]) {
    // Avoid duplicates by checking fileId and targetProvider combination
    const filteredTasks = tasks.filter(newTask => 
      !this.queue.some(existingTask => 
        existingTask.fileId === newTask.fileId && 
        existingTask.targetProvider === newTask.targetProvider &&
        existingTask.status !== 'done' && 
        existingTask.status !== 'failed'
      )
    );

    this.queue = [...this.queue, ...filteredTasks];
    await this.saveQueue();
    this.notifyListeners();

    // Trigger processing
    if (!this.isProcessing && !this.isPaused) {
      this.processNext();
    }
  }

  // Get current queue
  public getQueue(): TransferTask[] {
    return [...this.queue];
  }

  // Register state/progress change listener
  public registerListener(listener: QueueListener) {
    this.listeners.add(listener);
    // Push immediate update
    listener([...this.queue]);
  }

  // Unregister listener
  public unregisterListener(listener: QueueListener) {
    this.listeners.delete(listener);
  }

  private notifyListeners() {
    const queueCopy = [...this.queue];
    this.listeners.forEach(l => l(queueCopy));
  }

  // Pause the queue processing
  public async pauseQueue() {
    this.isPaused = true;
    // Set all pending/uploading tasks to paused
    this.queue = this.queue.map(t => 
      t.status === 'pending' || t.status === 'uploading' 
        ? { ...t, status: 'paused' } 
        : t
    );
    await this.saveQueue();
    this.notifyListeners();
    this.stopConnectionCheck();
  }

  // Resume the queue processing
  public async resumeQueue() {
    this.isPaused = false;
    this.queue = this.queue.map(t => 
      t.status === 'paused' ? { ...t, status: 'pending' } : t
    );
    await this.saveQueue();
    this.notifyListeners();

    if (!this.isProcessing) {
      this.processNext();
    }
  }

  // Clear completed and failed tasks
  public async clearCompleted() {
    this.queue = this.queue.filter(t => t.status !== 'done' && t.status !== 'failed');
    await this.saveQueue();
    this.notifyListeners();
  }

  // Clear entire queue
  public async clearAll() {
    this.queue = [];
    this.isProcessing = false;
    await this.saveQueue();
    this.notifyListeners();
    this.stopConnectionCheck();
  }

  // Connection check helper: Ping backend server
  private async checkConnectivity(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 3000); // 3 sec timeout

      const res = await fetch(`${BACKEND_URL}/api/connections`, {
        signal: controller.signal
      });
      clearTimeout(id);
      return res.status === 200 || res.status === 401 || res.status === 403; // Any response indicates server is reachable
    } catch {
      return false;
    }
  }

  // Start checking connection status periodically if offline
  private startConnectionCheck() {
    if (this.checkInterval) return;
    console.log('[QueueManager] Server unreachable. Starting periodic connectivity checks...');
    this.checkInterval = setInterval(async () => {
      const isOnline = await this.checkConnectivity();
      if (isOnline) {
        console.log('[QueueManager] Connectivity restored! Resuming queue processing.');
        this.stopConnectionCheck();
        // Reset paused items to pending and run
        this.queue = this.queue.map(t => 
          t.status === 'paused' ? { ...t, status: 'pending' } : t
        );
        this.notifyListeners();
        this.processNext();
      }
    }, 5000); // Check every 5 seconds
  }

  private stopConnectionCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // Core Processing Loop
  private async processNext() {
    if (this.isPaused) {
      this.isProcessing = false;
      return;
    }

    // Find first task that is pending
    const nextIndex = this.queue.findIndex(t => t.status === 'pending');
    if (nextIndex === -1) {
      this.isProcessing = false;
      return;
    }

    this.isProcessing = true;
    const task = this.queue[nextIndex];

    // Set task to uploading
    this.updateTaskStatus(task.id, 'uploading', 10);

    try {
      // Check connectivity before triggering API call
      const isOnline = await this.checkConnectivity();
      if (!isOnline) {
        throw new Error('Network offline');
      }

      const token = await Storage.getItem('authToken');
      if (!token) throw new Error('Authentication token missing');

      // Slowly increment progress in UI during transfer (fake smooth animation)
      let fakeProgress = 10;
      const progressTimer = setInterval(() => {
        if (fakeProgress < 90) {
          fakeProgress += 10;
          this.updateTaskStatus(task.id, 'uploading', fakeProgress);
        }
      }, 500);

      // Perform Direct Cloud Transfer
      const response = await fetch(`${BACKEND_URL}/api/files/transfer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fileId: task.fileId,
          targetProviderId: task.targetProvider,
          folder: task.folder || ''
        })
      });

      clearInterval(progressTimer);

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Cloud transfer failed');
      }

      // Mark task as done
      this.updateTaskStatus(task.id, 'done', 100);
    } catch (err: any) {
      console.warn('[QueueManager] Task failed:', task.fileName, err.message);

      if (err.message === 'Network offline' || err.message.includes('Network request failed') || err.message.includes('aborted')) {
        // Network drop: pause queue, set status to paused, start connection pinging
        this.updateTaskStatus(task.id, 'paused', task.progress);
        this.isProcessing = false;
        this.startConnectionCheck();
        return;
      } else {
        // Logical/API failure: fail this specific task, continue to the next one
        this.updateTaskStatus(task.id, 'failed', 0, err.message);
      }
    }

    // Process next task
    this.processNext();
  }

  private updateTaskStatus(id: string, status: TransferTask['status'], progress: number, error?: string) {
    this.queue = this.queue.map(t => 
      t.id === id ? { ...t, status, progress, error } : t
    );
    this.saveQueue();
    this.notifyListeners();
  }
}

export const QueueManager = new QueueManagerService();

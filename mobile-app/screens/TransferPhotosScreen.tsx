import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StatusBar,
  Alert,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { QueueManager, TransferTask } from '../utils/QueueManager';

export default function TransferPhotosScreen() {
  const [queue, setQueue] = useState<TransferTask[]>([]);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    // Subscribe to QueueManager updates
    const handleUpdate = (updatedQueue: TransferTask[]) => {
      setQueue(updatedQueue);
    };

    QueueManager.registerListener(handleUpdate);
    return () => {
      QueueManager.unregisterListener(handleUpdate);
    };
  }, []);

  const handlePauseToggle = async () => {
    if (isPaused) {
      await QueueManager.resumeQueue();
      setIsPaused(false);
    } else {
      await QueueManager.pauseQueue();
      setIsPaused(true);
    }
  };

  const handleClearCompleted = async () => {
    await QueueManager.clearCompleted();
    Alert.alert('Queue Cleaned', 'Finished and failed tasks removed.');
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear Queue',
      'Remove all tasks and stop current transfers?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear All', 
          style: 'destructive',
          onPress: async () => {
            await QueueManager.clearAll();
            setIsPaused(false);
          }
        }
      ]
    );
  };

  const getStatusIcon = (status: TransferTask['status']) => {
    switch (status) {
      case 'done':
        return <Ionicons name="checkmark-circle" size={20} color="#10b981" />;
      case 'failed':
        return <Ionicons name="alert-circle" size={20} color="#ef4444" />;
      case 'uploading':
        return <ActivityIndicator size="small" color="#3b82f6" style={{ marginRight: 2 }} />;
      case 'paused':
        return <Ionicons name="pause-circle" size={20} color="#f59e0b" />;
      default:
        return <Ionicons name="time-outline" size={20} color="#64748b" />;
    }
  };

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'google-photos':
        return 'logo-google';
      case 'aws-s3':
        return 'logo-amazon';
      case 'dropbox':
        return 'logo-dropbox';
      case 'cloudinary':
        return 'cloud-upload-outline';
      default:
        return 'triangle'; // vercel-blob / others
    }
  };

  const getProviderColor = (provider: string) => {
    switch (provider) {
      case 'google-photos':
        return '#4285F4';
      case 'aws-s3':
        return '#FF9900';
      case 'dropbox':
        return '#0061FF';
      case 'cloudinary':
        return '#3448C5';
      default:
        return '#fff'; // vercel-blob
    }
  };

  const activeTask = queue.find(t => t.status === 'uploading');
  const pendingCount = queue.filter(t => t.status === 'pending').length;
  const doneCount = queue.filter(t => t.status === 'done').length;
  const failedCount = queue.filter(t => t.status === 'failed').length;

  const renderQueueItem = ({ item }: { item: TransferTask }) => {
    const isUploading = item.status === 'uploading';
    return (
      <View style={[styles.taskCard, isUploading && styles.taskCardActive]}>
        <View style={styles.taskHeader}>
          <View style={styles.taskMainInfo}>
            <View style={styles.directionRow}>
              <View style={[styles.miniIconBox, { backgroundColor: getProviderColor(item.sourceProvider) + '15' }]}>
                <Ionicons name={getProviderIcon(item.sourceProvider) as any} size={14} color={getProviderColor(item.sourceProvider)} />
              </View>
              <Ionicons name="arrow-forward" size={12} color="#64748b" style={{ marginHorizontal: 6 }} />
              <View style={[styles.miniIconBox, { backgroundColor: getProviderColor(item.targetProvider) + '15' }]}>
                <Ionicons name={getProviderIcon(item.targetProvider) as any} size={14} color={getProviderColor(item.targetProvider)} />
              </View>
            </View>
            <Text style={styles.fileName} numberOfLines={1}>{item.fileName}</Text>
          </View>
          <View style={styles.statusBox}>
            {getStatusIcon(item.status)}
            <Text style={[styles.statusText, styles[`status_${item.status}`]]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        {isUploading && (
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
            </View>
            <Text style={styles.progressPct}>{item.progress}%</Text>
          </View>
        )}

        {item.error && (
          <Text style={styles.errorText} numberOfLines={2}>
            {item.error}
          </Text>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Cloud Tunnel</Text>
          <Text style={styles.subtitle}>Background Multi-Cloud Transfer Engine</Text>
        </View>
      </View>

      {queue.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="swap-horizontal" size={48} color="#475569" />
          </View>
          <Text style={styles.emptyTitle}>Transfer Tunnel Idle</Text>
          <Text style={styles.emptySubtitle}>
            Go to the Gallery tab, select files, and click "Backup/Transfer" to queue cloud-to-cloud transfers.
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {/* Dashboard Summary */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNum}>{queue.length}</Text>
                <Text style={styles.summaryLabel}>Total</Text>
              </View>
              <View style={styles.summaryItemDivider} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: '#3b82f6' }]}>
                  {activeTask ? 1 : 0}
                </Text>
                <Text style={styles.summaryLabel}>Active</Text>
              </View>
              <View style={styles.summaryItemDivider} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: '#10b981' }]}>{doneCount}</Text>
                <Text style={styles.summaryLabel}>Completed</Text>
              </View>
              <View style={styles.summaryItemDivider} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryNum, { color: '#ef4444' }]}>{failedCount}</Text>
                <Text style={styles.summaryLabel}>Failed</Text>
              </View>
            </View>

            {/* Controls Bar */}
            <View style={styles.controlsBar}>
              <TouchableOpacity 
                style={[styles.controlBtn, isPaused ? styles.controlBtnActive : styles.controlBtnPause]}
                onPress={handlePauseToggle}
                activeOpacity={0.8}
              >
                <Ionicons name={isPaused ? "play" : "pause"} size={16} color="#fff" />
                <Text style={styles.controlBtnText}>{isPaused ? 'Resume' : 'Pause All'}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.controlBtn, styles.controlBtnClear]}
                onPress={handleClearCompleted}
                activeOpacity={0.8}
              >
                <Ionicons name="brush-outline" size={16} color="#94a3b8" />
                <Text style={[styles.controlBtnText, { color: '#94a3b8' }]}>Clear Done</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.controlBtn, styles.controlBtnTrash]}
                onPress={handleClearAll}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={16} color="#ef4444" />
                <Text style={[styles.controlBtnText, { color: '#ef4444' }]}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Queue List */}
          <Text style={styles.sectionTitle}>Transfer Queue ({pendingCount} pending)</Text>
          <FlatList
            data={queue}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={renderQueueItem}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060b13' },
  header: { paddingHorizontal: 25, paddingTop: 15, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#0f172a' },
  title: { fontSize: 32, fontWeight: '900', color: '#fff', letterSpacing: -1 },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '500' },

  // Empty State
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyIconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1e293b', marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 22 },

  // Summary Dashboard
  summaryCard: { backgroundColor: '#0f172a', margin: 20, borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#1e293b' },
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginBottom: 20 },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryItemDivider: { width: 1, height: 35, backgroundColor: '#1e293b' },
  summaryNum: { fontSize: 24, fontWeight: '900', color: '#fff' },
  summaryLabel: { fontSize: 11, color: '#64748b', fontWeight: 'bold', marginTop: 4, textTransform: 'uppercase' },

  // Controls
  controlsBar: { flexDirection: 'row', gap: 10 },
  controlBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14, gap: 6 },
  controlBtnPause: { backgroundColor: '#3b82f6' },
  controlBtnActive: { backgroundColor: '#10b981' },
  controlBtnClear: { backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#334155' },
  controlBtnTrash: { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)' },
  controlBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },

  // Task Cards
  sectionTitle: { color: '#64748b', fontSize: 12, fontWeight: 'bold', marginHorizontal: 25, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  listContainer: { paddingHorizontal: 20, paddingBottom: 40 },
  taskCard: { backgroundColor: '#0f172a', padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: '#1e293b' },
  taskCardActive: { borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.03)' },
  taskHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  taskMainInfo: { flex: 1, paddingRight: 15 },
  directionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  miniIconBox: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  fileName: { color: '#fff', fontSize: 15, fontWeight: '600' },
  
  statusBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  status_done: { color: '#10b981' },
  status_failed: { color: '#ef4444' },
  status_uploading: { color: '#3b82f6' },
  status_paused: { color: '#f59e0b' },
  status_pending: { color: '#64748b' },

  // Progress
  progressSection: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  progressTrack: { flex: 1, height: 6, backgroundColor: '#060b13', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#3b82f6', borderRadius: 3 },
  progressPct: { color: '#3b82f6', fontSize: 12, fontWeight: 'bold', width: 35, textAlign: 'right' },
  
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 8, fontStyle: 'italic' }
});
export type { TransferTask };

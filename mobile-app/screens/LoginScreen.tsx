import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
  StatusBar, ScrollView, Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Storage } from '../utils/storage';
import { BACKEND_URL } from '../utils/constants';

export default function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // QR Code Scanner State
  const [scannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanProcessed, setScanProcessed] = useState(false);

  const handleQRScan = async (data: string) => {
    if (scanProcessed) return;
    setScanProcessed(true);

    try {
      const parsed = JSON.parse(data);
      if (parsed.type === 'cloudvault-link' && parsed.token && parsed.user) {
        await Storage.setItem('authToken', parsed.token);
        await Storage.setItem('user', JSON.stringify(parsed.user));
        
        Alert.alert(
          'Vault Linked',
          `Successfully connected to vault as ${parsed.user.name || 'User'}!`,
          [{ text: 'OK', onPress: () => {
            setScannerVisible(false);
            setScanProcessed(false);
            onLogin();
          }}]
        );
      } else {
        throw new Error('Invalid vault QR structure.');
      }
    } catch (err) {
      Alert.alert(
        'Scan Failed',
        'Could not link session. Please verify you are scanning the desktop CloudVault Link QR code.',
        [{ text: 'Retry', onPress: () => setScanProcessed(false) }]
      );
    }
  };

  const handleOpenScanner = async () => {
    if (!permission) {
      return;
    }
    
    if (!permission.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert(
          'Camera Access Required',
          'Camera permission is required to scan the desktop link QR code. Please enable it in system settings.'
        );
        return;
      }
    }
    setScanProcessed(false);
    setScannerVisible(true);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Access Denied', 'Please enter your vault credentials.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Identity verification failed');

      await Storage.setItem('authToken', data.token);
      await Storage.setItem('user', JSON.stringify(data.user));
      onLogin();
    } catch (err: any) {
      Alert.alert('Identity Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.headerDecor}>
        <View style={styles.glow} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="infinite" size={32} color="#fff" />
            </View>
          </View>
          
          <Text style={styles.logoText}>CloudVault</Text>
          <Text style={styles.subtitleText}>Unified Multi-Cloud Intelligence</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color="#475569" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Vault Email"
              placeholderTextColor="#475569"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color="#475569" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Master Password"
              placeholderTextColor="#475569"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleLogin} 
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Authenticate</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.qrButton} 
            onPress={handleOpenScanner}
            activeOpacity={0.8}
          >
            <Ionicons name="qr-code-outline" size={20} color="#a855f7" style={{ marginRight: 8 }} />
            <Text style={styles.qrButtonText}>Link via QR Code</Text>
          </TouchableOpacity>

          {/* QR Scanner Modal */}
          <Modal visible={scannerVisible} animationType="slide" transparent={false}>
            <View style={styles.scannerContainer}>
              <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                onBarcodeScanned={({ data }) => {
                  if (data) handleQRScan(data);
                }}
              />
              {/* Overlay to show scanning area */}
              <View style={styles.scannerOverlay}>
                <View style={styles.scannerTargetBox}>
                  <View style={[styles.corner, styles.topLeft]} />
                  <View style={[styles.corner, styles.topRight]} />
                  <View style={[styles.corner, styles.bottomLeft]} />
                  <View style={[styles.corner, styles.bottomRight]} />
                </View>
                <Text style={styles.scannerInstructions}>
                  Align the desktop QR code inside the box
                </Text>
              </View>
              
              {/* Cancel button */}
              <TouchableOpacity 
                style={styles.closeScannerBtn} 
                onPress={() => setScannerVisible(false)}
              >
                <Ionicons name="close-circle" size={54} color="#fff" />
              </TouchableOpacity>
            </View>
          </Modal>

          <View style={styles.demoBox}>
            <Text style={styles.demoText}>Demo: admin@cloudvault.com / admin123</Text>
          </View>

          <View style={styles.footer}>
            <Ionicons name="shield-checkmark" size={12} color="#10b981" />
            <Text style={styles.footerText}>AES-256 GCM END-TO-END ENCRYPTED</Text>
          </View>
        </View>

        {/* Features Section */}
        <View style={styles.featuresSection}>
          <Text style={styles.featuresTitle}>Why CloudVault?</Text>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: 'rgba(168,85,247,0.15)' }]}>
              <Ionicons name="swap-horizontal" size={20} color="#a855f7" />
            </View>
            <View style={styles.featureTexts}>
              <Text style={styles.featureHeading}>Zero-Cost Duplicate Detection</Text>
              <Text style={styles.featureDesc}>Mathematical pHash comparison finds similar photos without expensive AI costs.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
              <Ionicons name="cloud-done" size={20} color="#3b82f6" />
            </View>
            <View style={styles.featureTexts}>
              <Text style={styles.featureHeading}>Multi-Cloud Sync</Text>
              <Text style={styles.featureDesc}>Transfer assets seamlessly between Google Photos, AWS S3, and Vercel Blob.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
              <Ionicons name="color-wand" size={20} color="#10b981" />
            </View>
            <View style={styles.featureTexts}>
              <Text style={styles.featureHeading}>AI Auto-Tagging</Text>
              <Text style={styles.featureDesc}>Premium users enjoy automated object and text detection on upload.</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060b13', justifyContent: 'center' },
  scrollContent: { padding: 24, paddingTop: Platform.OS === 'ios' ? 60 : 40, justifyContent: 'center', flexGrow: 1 },
  headerDecor: { position: 'absolute', top: 0, left: 0, right: 0, height: 300, overflow: 'hidden' },
  glow: { 
    position: 'absolute', 
    top: -100, 
    left: '10%', 
    width: '80%', 
    height: 400, 
    backgroundColor: '#a855f7', 
    opacity: 0.15, 
    borderRadius: 200,
    transform: [{ scaleX: 1.5 }]
  },
  card: {
    backgroundColor: '#0f172a',
    padding: 30,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: '#1e293b',
    ...Platform.select({
      ios: {
        shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.4, shadowRadius: 40,
      },
      android: { elevation: 10 },
      web: { boxShadow: '0px 20px 40px rgba(0, 0, 0, 0.4)' }
    })
  },
  logoContainer: { alignItems: 'center', marginBottom: 15 },
  logoCircle: { 
    width: 64, 
    height: 64, 
    borderRadius: 20, 
    backgroundColor: '#a855f7', 
    justifyContent: 'center', 
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#a855f7', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 15
      },
      web: { boxShadow: '0px 8px 15px rgba(168, 85, 247, 0.5)' }
    })
  },
  logoText: { fontSize: 32, fontWeight: '900', color: '#fff', textAlign: 'center', letterSpacing: -1 },
  subtitleText: { color: '#64748b', textAlign: 'center', marginBottom: 35, fontSize: 13, fontWeight: '500' },
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#060b13', 
    borderRadius: 16, 
    marginBottom: 15, 
    borderWidth: 1, 
    borderColor: '#1e293b' 
  },
  inputIcon: { marginLeft: 16 },
  input: {
    flex: 1,
    padding: 16,
    color: '#fff',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#a855f7',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#a855f7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8
      },
      web: { boxShadow: '0px 4px 8px rgba(168, 85, 247, 0.3)' }
    })
  },
  buttonDisabled: { 
    backgroundColor: '#1e293b',
    ...Platform.select({
      ios: { shadowOpacity: 0 },
      web: { boxShadow: 'none' }
    })
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold', letterSpacing: 0.5 },
  demoBox: { marginTop: 20, padding: 10, backgroundColor: 'rgba(168, 85, 247, 0.1)', borderRadius: 10 },
  demoText: { color: '#a855f7', fontSize: 11, textAlign: 'center', fontWeight: '600' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  footerText: { color: '#334155', fontSize: 10, fontWeight: '900', marginLeft: 6, letterSpacing: 1 },
  // Features Section
  featuresSection: {
    marginTop: 40,
    paddingHorizontal: 10,
    paddingBottom: 20
  },
  featuresTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  featureItem: {
    flexDirection: 'row',
    marginBottom: 24,
    alignItems: 'center'
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16
  },
  featureTexts: {
    flex: 1
  },
  featureHeading: { color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 4 },
  featureDesc: { color: '#64748b', fontSize: 12, lineHeight: 16 },
  
  // Scanner Styles
  qrButton: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: '#a855f7',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    backgroundColor: 'rgba(168, 85, 247, 0.05)'
  },
  qrButtonText: { color: '#a855f7', fontSize: 16, fontWeight: 'bold' },
  scannerContainer: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  scannerOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  scannerTargetBox: {
    width: 260,
    height: 260,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#a855f7',
  },
  topLeft: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 16 },
  topRight: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 16 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 16 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 16 },
  scannerInstructions: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 30,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    overflow: 'hidden'
  },
  closeScannerBtn: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8
  },
});

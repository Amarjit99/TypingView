import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity } from 'react-native';
import { colors } from '../theme/colors';

interface SettingRowProps {
  label: string;
  description?: string;
  right?: React.ReactNode;
}

function SettingRow({ label, description, right }: SettingRowProps) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingInfo}>
        <Text style={styles.settingLabel}>{label}</Text>
        {description && <Text style={styles.settingDescription}>{description}</Text>}
      </View>
      {right}
    </View>
  );
}

export default function SettingsScreen() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [keyboardLayout, setKeyboardLayout] = useState<'qwerty' | 'dvorak' | 'colemak'>('qwerty');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const layouts = ['qwerty', 'dvorak', 'colemak'] as const;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Gameplay</Text>
        <View style={styles.sectionCard}>
          <SettingRow
            label="Sound Effects"
            description="Keyboard clicks and UI sounds"
            right={
              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                trackColor={{ false: colors.surface, true: colors.primary + '60' }}
                thumbColor={soundEnabled ? colors.primary : colors.textSecondary}
              />
            }
          />
          <View style={styles.divider} />
          <SettingRow
            label="Haptics & Vibration"
            description="Touch feedback on key press"
            right={
              <Switch
                value={hapticsEnabled}
                onValueChange={setHapticsEnabled}
                trackColor={{ false: colors.surface, true: colors.secondary + '60' }}
                thumbColor={hapticsEnabled ? colors.secondary : colors.textSecondary}
              />
            }
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Keyboard Layout</Text>
        <View style={styles.sectionCard}>
          {layouts.map((layout, index) => (
            <React.Fragment key={layout}>
              <TouchableOpacity
                style={styles.layoutRow}
                onPress={() => setKeyboardLayout(layout)}
              >
                <Text style={[styles.layoutLabel, {
                  color: keyboardLayout === layout ? colors.primary : colors.text,
                  fontWeight: keyboardLayout === layout ? '700' : '400',
                }]}>
                  {layout.charAt(0).toUpperCase() + layout.slice(1)}
                </Text>
                {keyboardLayout === layout && (
                  <View style={styles.checkCircle}>
                    <View style={styles.checkInner} />
                  </View>
                )}
              </TouchableOpacity>
              {index < layouts.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.sectionCard}>
          <SettingRow
            label="Dark Theme"
            description="Use dark color scheme"
            right={
              <Switch
                value={theme === 'dark'}
                onValueChange={(val) => setTheme(val ? 'dark' : 'light')}
                trackColor={{ false: colors.surface, true: colors.accent + '60' }}
                thumbColor={theme === 'dark' ? colors.accent : colors.textSecondary}
              />
            }
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.sectionCard}>
          <TouchableOpacity style={styles.actionRow}>
            <Text style={styles.actionText}>Change Password</Text>
            <Text style={styles.actionArrow}>{'>'}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow}>
            <Text style={styles.actionText}>Delete Account</Text>
            <Text style={[styles.actionArrow, { color: colors.error }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.sectionCard}>
          <SettingRow label="Version" right={<Text style={styles.versionText}>1.0.0</Text>} />
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow}>
            <Text style={styles.actionText}>Privacy Policy</Text>
            <Text style={styles.actionArrow}>{'>'}</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow}>
            <Text style={styles.actionText}>Terms of Service</Text>
            <Text style={styles.actionArrow}>{'>'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
    marginTop: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.text,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingInfo: {
    flex: 1,
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  settingDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 16,
  },
  layoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  layoutLabel: {
    fontSize: 15,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  actionText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  actionArrow: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  versionText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});

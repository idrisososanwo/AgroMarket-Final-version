import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/colors';

export interface ErrorMessageProps {
  message: string;
  code?: string;
  style?: ViewStyle;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, code, style }) => {
  if (!message) return null;

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.icon}>⚠️</Text>
      <View style={styles.textContainer}>
        {code ? <Text style={styles.codeText}>{code}</Text> : null}
        <Text style={styles.messageText}>{message}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.status.errorBg,
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  icon: {
    fontSize: 16,
  },
  textContainer: {
    flex: 1,
  },
  codeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.status.error,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  messageText: {
    fontSize: 13,
    color: '#991b1b',
    lineHeight: 18,
  },
});

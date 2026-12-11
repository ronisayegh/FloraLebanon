import { Card, SafeInsetsWrapper, ThemedBtnTxt, ThemedTxt, ThemedView } from '@/components/basic';
import { MainColor } from '@/constants/Config';
import { useDefaultContext } from '@/hooks';
import { GlobalStyle } from '@/styles';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { SubmitResultState } from '../types';

type SubmitResultViewProps = {
  submitResult: SubmitResultState;
  onBack: () => void;
  onReset: () => void;
};

const renderMessageWithLinks = (message: string) => {
  const parts = message.split(/(%[^%]+%)/g);
  const router = useRouter();
  return (
    <View style={[GlobalStyle.row, GlobalStyle.tMar8, GlobalStyle.flexCenter, GlobalStyle.wrap, { gap: 1 }]}>
      {parts.map((part, index) => {
        const isLink = part.startsWith('%') && part.endsWith('%');
        const label = isLink ? part.slice(1, -1) : part;
        if (!isLink) return <ThemedTxt key={index} text={label} variant="Secondary" rem={0.875} />;
        return (
          <TouchableOpacity key={index} onPress={() => router.replace('/Modals/Submissions')}>
            <ThemedTxt text={label} color={MainColor} rem={0.875} fontWeight="700" />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const renderResultHint = (kind: SubmitResultState['kind'], queueReasonCode?: string) => {
  if (kind === 'queued') {
    return (
      <ThemedView style={[styles.resultHint, styles.queueReminder]}>
        <ThemedTxt text="Your observation is saved, but not submitted yet." color={MainColor} fontWeight="700" rem={1} center />
        <ThemedTxt
          text={
            queueReasonCode === 'NO_USER'
              ? 'Log in or sign up later to submit it from your queue.'
              : 'It will be sent automatically from your queue.'
          }
          variant="Secondary"
          center
          rem={0.875}
          style={styles.queueReminderText}
        />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.resultHint}>
      <ThemedTxt
        text={kind === 'success' ? '🎉 Thank you for contributing to Lebanon biodiversity research.' : 'You can continue after fixing the issue above.'}
        variant="Secondary"
        center
        rem={0.75}
      />
    </ThemedView>
  );
};

type UploadStatus = { state: 'preparing' | 'uploading' | 'waiting' | 'sent'; fraction: number; message?: string };

// Live status of an observation that is uploading in the background.
const useUploadStatus = (queueId?: string): UploadStatus | null => {
  const { SubmissionQueueContext } = useDefaultContext();
  if (!queueId) return null;
  const fraction = SubmissionQueueContext.uploadProgress[queueId];
  const queued = SubmissionQueueContext.value.find(item => item.id === queueId);
  if (fraction !== undefined) return { state: fraction > 0 ? 'uploading' : 'preparing', fraction };
  if (!queued) return { state: 'sent', fraction: 1 };
  if (queued.reason.code === 'UPLOADING') return { state: 'preparing', fraction: 0 };
  return { state: 'waiting', fraction: 0, message: queued.reason.message };
};

const UploadStatusPanel = ({ status }: { status: UploadStatus }) => {
  const percent = Math.round(status.fraction * 100);
  const title =
    status.state === 'sent'
      ? 'Sent successfully'
      : status.state === 'uploading'
        ? `Uploading ${percent}%`
        : status.state === 'preparing'
          ? 'Preparing photos for upload...'
          : 'Waiting to upload';
  const detail =
    status.state === 'sent'
      ? 'Thank you for contributing to Lebanon biodiversity research.'
      : status.state === 'waiting'
        ? `${status.message} It will be sent automatically.`
        : 'You can leave this screen. The upload continues while the app is open.';

  return (
    <ThemedView style={[styles.resultHint, styles.queueReminder]}>
      <ThemedTxt text={title} color={status.state === 'sent' ? '#2E9B4B' : MainColor} fontWeight="700" rem={1} center />
      {status.state !== 'sent' && status.state !== 'waiting' ? (
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.max(4, percent)}%` }]} />
        </View>
      ) : null}
      <ThemedTxt text={detail} variant="Secondary" center rem={0.875} style={styles.queueReminderText} />
    </ThemedView>
  );
};

const SubmitResultView = ({ submitResult, onBack, onReset }: SubmitResultViewProps) => {
  const router = useRouter();
  const primaryLabel = submitResult.kind === 'error' ? 'Back' : 'Done';
  const uploadStatus = useUploadStatus(submitResult.kind === 'uploading' ? submitResult.queueId : undefined);
  const iconName =
    submitResult.kind === 'success' || uploadStatus?.state === 'sent'
      ? 'checkmark-circle'
      : submitResult.kind === 'uploading'
        ? 'cloud-upload-outline'
        : submitResult.kind === 'queued'
          ? 'time-outline'
          : 'alert-circle-outline';
  const iconColor = submitResult.kind === 'success' || uploadStatus?.state === 'sent' ? '#2E9B4B' : submitResult.kind === 'error' ? '#B42318' : MainColor;

  return (
    <SafeInsetsWrapper>
      <ThemedView style={[GlobalStyle.flex, styles.submitStateScreen]} variant="Container">
        <Card style={styles.submitResultCard}>
          <Ionicons name={iconName} size={56} color={iconColor} style={styles.submitStateIcon} />
          <ThemedTxt text={submitResult.title} color={MainColor} fontWeight="700" rem={1.25} center />
          {renderMessageWithLinks(submitResult.message)}

          <View style={styles.resultDivider} />

          <Card showBorder borderColor={MainColor} style={styles.resultDetailsCard} shadow={false}>
            <ThemedTxt text="Observation Details" color={MainColor} rem={1.1} style={GlobalStyle.bMar12} />
            {submitResult.detailRows.map(row => (
              <View key={row.label} style={styles.resultDetailRow}>
                <ThemedTxt text={`${row.label}:`} variant="Secondary" fontSize={15} style={styles.resultDetailLabel} />
                <ThemedTxt text={row.value} color={MainColor} fontSize={15} style={styles.resultDetailValue} />
              </View>
            ))}
          </Card>

          {uploadStatus ? <UploadStatusPanel status={uploadStatus} /> : renderResultHint(submitResult.kind, submitResult.queueReasonCode)}

          <View style={styles.resultActions}>
            {submitResult.kind === 'queued' && submitResult.queueReasonCode === 'NO_USER' ? (
              <ThemedBtnTxt
                text="Log In"
                variant="OutLine"
                buttonStyle={styles.resultLoginButton}
                onPress={() => router.replace('/Pages/LoginFlow/Login')}
                rem={1.1}
              />
            ) : null}
            <ThemedBtnTxt
              text={primaryLabel}
              buttonStyle={styles.resultPrimaryButton}
              onPress={() => {
                if (submitResult.kind !== 'error') router.replace('/Modals/Submissions');
                else onBack();
              }}
              rem={1.2}
            />
            <ThemedBtnTxt text="Take Photos of Another Plant" rem={1.1} variant="OutLine" buttonStyle={styles.resultSecondaryButton} onPress={onReset} />
          </View>
        </Card>
      </ThemedView>
    </SafeInsetsWrapper>
  );
};

const styles = StyleSheet.create({
  submitStateScreen: {
    justifyContent: 'center',
    padding: 20,
  },
  submitResultCard: {
    borderRadius: 22,
    paddingHorizontal: 0,
    paddingVertical: 24,
    overflow: 'hidden',
  },
  submitStateIcon: {
    marginBottom: 12,
    alignSelf: 'center',
  },
  resultDivider: {
    marginTop: 20,
    borderTopWidth: 1.5,
    borderTopColor: MainColor,
  },
  resultDetailsCard: {
    marginHorizontal: 16,
    marginTop: 20,
    borderWidth: 1.5,
    borderRadius: 18,
  },
  resultDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 10,
    gap: 12,
  },
  // Values read left-to-right next to a fixed-width label column. They were
  // right-aligned, so wrapped values (IDs, reasons, coordinates) looked RTL.
  resultDetailLabel: {
    width: '38%',
  },
  resultDetailValue: {
    flex: 1,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  resultHint: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    paddingHorizontal: 2,
    paddingVertical: 12,
  },
  queueReminder: {
    borderWidth: 1.5,
    borderColor: MainColor,
    paddingHorizontal: 12,
    backgroundColor: '#FFF7F9',
  },
  queueReminderText: {
    marginTop: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EADDE1',
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: MainColor,
  },
  resultActions: {
    marginTop: 24,
    borderTopWidth: 1.5,
    borderTopColor: MainColor,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  resultPrimaryButton: {
    marginBottom: 12,
    padding: 12,
  },
  resultLoginButton: {
    marginBottom: 12,
    padding: 12,
  },
  resultSecondaryButton: {
    padding: 12,
  },
});

export default SubmitResultView;

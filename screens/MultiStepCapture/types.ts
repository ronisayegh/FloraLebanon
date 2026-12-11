export type SubmitResultState = {
  kind: 'success' | 'queued' | 'uploading' | 'error';
  title: string;
  message: string;
  queueReasonCode?: string;
  // Set for 'uploading': the queue item being sent in the background.
  queueId?: string;
  detailRows: Array<{ label: string; value: string }>;
};

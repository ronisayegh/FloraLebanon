import { SUBMISSION_IMAGES_CONVERT_TO_JPEG } from '@/constants/Config';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image } from 'react-native';
import type { FileType } from './FileUtils';

const DEFAULT_SUBMISSION_JPEG_QUALITY = 0.8;
// Longest side of an uploaded photo. Full-resolution photos (~3 MB each) made
// multi-photo submissions too large to upload reliably; 2048px keeps plenty of
// detail for identification at roughly a quarter of the size.
export const SUBMISSION_IMAGE_MAX_DIMENSION = 2048;

const getJpegName = (file: FileType, index: number) => {
  const baseName = file.name?.replace(/\.[^.]+$/, '') || `submission-photo-${index + 1}`;
  return `${baseName}.jpg`;
};

const getImageSize = (uri: string) =>
  new Promise<{ width: number; height: number } | null>(resolve => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(null),
    );
  });

export const buildResizeAction = async (uri: string, maxDimension = SUBMISSION_IMAGE_MAX_DIMENSION): Promise<ImageManipulator.Action[]> => {
  const size = await getImageSize(uri);
  if (!size || Math.max(size.width, size.height) <= maxDimension) return [];
  return [{ resize: size.width >= size.height ? { width: maxDimension } : { height: maxDimension } }];
};

export const PrepareSubmissionImage = async (file: FileType, index = 0, quality = DEFAULT_SUBMISSION_JPEG_QUALITY): Promise<FileType> => {
  if (!file.type?.startsWith('image/')) return file;
  if (!SUBMISSION_IMAGES_CONVERT_TO_JPEG) return file;

  const actions = await buildResizeAction(file.uri);
  const normalized = await ImageManipulator.manipulateAsync(file.uri, actions, {
    compress: quality,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  return {
    ...file,
    uri: normalized.uri,
    type: 'image/jpeg',
    name: getJpegName(file, index),
  };
};

// Sequential on purpose: decoding many full-resolution photos at once can run
// Android out of memory.
export const PrepareSubmissionImages = async (files: FileType[], quality = DEFAULT_SUBMISSION_JPEG_QUALITY) => {
  const prepared: FileType[] = [];
  for (let index = 0; index < files.length; index += 1) {
    prepared.push(await PrepareSubmissionImage(files[index]!, index, quality));
  }
  return prepared;
};

export const GetSubmissionImageSettings = () => ({
  format: 'JPEG',
  quality: DEFAULT_SUBMISSION_JPEG_QUALITY,
  maxDimension: SUBMISSION_IMAGE_MAX_DIMENSION,
});

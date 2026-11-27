import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { ChecklistPhoto } from './checklists';

export type ChecklistPhotoPickResult =
  | { status: 'picked'; photo: ChecklistPhoto }
  | { status: 'canceled' }
  | { status: 'error'; message: string };

/**
 * Abre a câmera (ou a galeria na web) para anexar a foto de um item.
 * Usado no preenchimento e na edição do checklist.
 */
export async function pickChecklistPhoto(fallbackName: string): Promise<ChecklistPhotoPickResult> {
  try {
    let result: ImagePicker.ImagePickerResult;

    if (Platform.OS === 'web') {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
    } else {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        return { status: 'error', message: 'Permita o acesso à câmera para anexar a foto.' };
      }

      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    }

    const asset = result.canceled ? undefined : result.assets[0];

    if (!asset) {
      return { status: 'canceled' };
    }

    return {
      status: 'picked',
      photo: {
        uri: asset.uri,
        name: asset.fileName ?? fallbackName,
        mimeType: asset.mimeType ?? 'image/jpeg',
        file: asset.file,
      },
    };
  } catch {
    return { status: 'error', message: 'Não foi possível abrir a câmera. Tente novamente.' };
  }
}

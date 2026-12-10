// JS side of the app's own native MediaSession plugin (android/app/.../media/).
import { registerPlugin } from '@capacitor/core';

export const NativeMedia = registerPlugin('MediaSession');

export interface ThemeTokens {
  navy: string;
  navyMid: string;
  powder: string;
  frost: string;
  coral: string;
  surface: string;
}

export function getThemeTokens(): ThemeTokens {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      navy: '',
      navyMid: '',
      powder: '',
      frost: '',
      coral: '',
      surface: '',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  return {
    navy: styles.getPropertyValue('--fv-navy').trim(),
    navyMid: styles.getPropertyValue('--fv-navy-mid').trim(),
    powder: styles.getPropertyValue('--fv-powder').trim(),
    frost: styles.getPropertyValue('--fv-frost').trim(),
    coral: styles.getPropertyValue('--fv-coral').trim(),
    surface: styles.getPropertyValue('--fv-surface').trim(),
  };
}

export function hasWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export interface ThemeTokens {
  navy: string;
  navyMid: string;
  powder: string;
  powderDeep: string;
  frost: string;
  coral: string;
  coralDeep: string;
  surface: string;
  success: string;
  muted: string;
}

export function getThemeTokens(): ThemeTokens {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      navy: '',
      navyMid: '',
      powder: '',
      powderDeep: '',
      frost: '',
      coral: '',
      coralDeep: '',
      surface: '',
      success: '',
      muted: '',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  return {
    navy: styles.getPropertyValue('--fv-navy').trim(),
    navyMid: styles.getPropertyValue('--fv-navy-mid').trim(),
    powder: styles.getPropertyValue('--fv-powder').trim(),
    powderDeep: styles.getPropertyValue('--fv-powder-deep').trim(),
    frost: styles.getPropertyValue('--fv-frost').trim(),
    coral: styles.getPropertyValue('--fv-coral').trim(),
    coralDeep: styles.getPropertyValue('--fv-coral-deep').trim(),
    surface: styles.getPropertyValue('--fv-surface').trim(),
    success: styles.getPropertyValue('--fv-success').trim(),
    muted: styles.getPropertyValue('--fv-muted').trim(),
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

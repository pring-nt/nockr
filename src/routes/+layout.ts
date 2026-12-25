import { browser, dev } from '$app/environment';
import { injectAnalytics } from '@vercel/analytics/sveltekit';

if (browser && window.location.hostname.includes('vercel')) {
	injectAnalytics({ mode: dev ? 'development' : 'production' });
}

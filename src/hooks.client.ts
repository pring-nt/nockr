import { takeSlottleHandoff } from '$lib/stores/slottleHandoff';

// Runs before the router and analytics, so neither sees the grades in the link
takeSlottleHandoff();

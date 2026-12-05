// Jest setup provided by Grafana scaffolding
import './.config/jest-setup';

// React's scheduler keeps a MessageChannel open on recent Node versions, which stops Jest from exiting.
// Removing it makes the scheduler use timers instead.
globalThis.MessageChannel = undefined;

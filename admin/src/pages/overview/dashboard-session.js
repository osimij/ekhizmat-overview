import { getLowCodeState, subscribeLowCode, dispatchLowCode } from '../../../../apps/ministry/js/lowcode.js';
import { seed, apply, people } from './dashboard-data.js';

// Keep the exercise in memory. A single open tab handles commands in order,
// so two reviewers can't both act on the same revision. Other tabs mirror the
// snapshot and one takes over on the next request if the writer has closed.
export function connectSession(receive, failed) {
  const name = 'ekh-admin-overview';
  const shared = window.BroadcastChannel && navigator.locks;
  const channel = shared ? new BroadcastChannel(name) : null;
  const id = crypto.randomUUID();
  let state = seed(),
    release,
    timer,
    closed = false;

  function process({ from, command }) {
    const result = command ? apply(state, command) : null;
    if (command?.key === 'JUS-07:1' && state.submissionId && !result.error) {
      const event = { approve: 'APPROVE', return: 'REQUEST_CHANGES', publish: 'PUBLISH' }[command.action];
      if (event) {
        if (command.reason) dispatchLowCode('ADD_COMMENT', { body: command.reason });
        dispatchLowCode(event, { actor: people[command.role] });
      }
    }
    const data = { db: state, result, recipient: from };
    channel?.postMessage(data);
    // A BroadcastChannel doesn't deliver a tab its own messages.
    if (command || from === id) update(data);
  }
  function update({ db, result, recipient }) {
    state = db;
    if (recipient === id) clearTimeout(timer);
    receive({ db, result: recipient === id ? result : null });
  }
  if (channel) {
    channel.onmessage = ({ data }) => {
      if (data.db) update(data);
      else if (release) process(data);
    };
    channel.onmessageerror = failed;
  }
  function send(command) {
    const request = { from: id, command };
    if (!channel || release) {
      process(request);
      return;
    }
    navigator.locks
      .request(name, { ifAvailable: true }, (lock) => {
        if (closed) return;
        if (!lock) {
          channel.postMessage(request);
          timer = setTimeout(failed, 5000);
          return;
        }
        return new Promise((resolve) => {
          release = resolve;
          process(request);
        });
      })
      .catch(failed);
  }
  // A submitted ministry draft replaces the sample NGO service already in the queue.
  // Only the session writer applies this snapshot, including when two review tabs are open.
  function importSubmission() {
    const source = getLowCodeState();
    if (
      !source.submissionId ||
      state.submissionId === source.submissionId ||
      !['in_review', 'resubmitted'].includes(source.status)
    )
      return;
    const service = state.versions.find((v) => v.id === 'JUS-07');
    const fields = source.formFields.map((field) => field.label);
    state.submissionId = source.submissionId;
    service.name = source.serviceName;
    service.status = 'review';
    service.reason = null;
    if (service.history.at(-1)?.event !== 'submit') {
      service.history.push({ event: 'submit', by: 'editor', at: service.at });
    }
    service.form = 'JUS-NGO:1';
    const template = state.versions.find((v) => v.id === 'JUS-B');
    state.versions = state.versions.filter((v) => v.id !== 'JUS-NGO');
    state.versions.push({ ...template, id: 'JUS-NGO', name: source.serviceName, items: fields });
  }
  importSubmission();
  const unsubscribe = subscribeLowCode(() => {
    if ((channel && !release) || state.submissionId === getLowCodeState().submissionId) return;
    importSubmission();
    process({ from: id });
  });
  send();
  return {
    send,
    close() {
      closed = true;
      unsubscribe();
      clearTimeout(timer);
      release?.();
      channel?.close();
    },
  };
}

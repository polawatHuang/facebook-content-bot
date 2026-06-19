import { Notification } from 'electron'

export function sendNotification(title: string, body: string, icon?: string): void {
  if (Notification.isSupported()) {
    const n = new Notification({ title, body, icon })
    n.show()
  }
}

export function notifyPostPublished(postTitle: string): void {
  sendNotification('Post Published', `"${postTitle}" was published successfully.`)
}

export function notifyPostFailed(postTitle: string, reason?: string): void {
  sendNotification('Post Failed', `"${postTitle}" failed to publish. ${reason ?? ''}`)
}

export function notifyGroupShared(groupName: string): void {
  sendNotification('Shared to Group', `Post shared to "${groupName}" successfully.`)
}

export function notifyScheduleCreated(postTitle: string, scheduledAt: string): void {
  sendNotification('Scheduled', `"${postTitle}" scheduled for ${scheduledAt}.`)
}

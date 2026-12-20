import * as webPush from 'web-push';
import { Env } from './types';
import { sha256 } from './utils';

export interface StoredPushSubscription {
    endpoint: string;
    keys: {
        p256dh: string;
        auth: string;
    };
    createdAt: string;
}

export function getVapidConfig(env: Env): { publicKey: string; privateKey: string; subject: string } | null {
    const publicKey = String(env.VAPID_PUBLIC_KEY || '').trim();
    const privateKey = String(env.VAPID_PRIVATE_KEY || '').trim();
    if (!publicKey || !privateKey) return null;
    return {
        publicKey,
        privateKey,
        subject: String(env.VAPID_SUBJECT || `mailto:admin@${env.DOMAIN}`).trim(),
    };
}

export async function savePushSubscription(
    env: Env,
    email: string,
    subscription: StoredPushSubscription
): Promise<void> {
    const id = await sha256(subscription.endpoint);
    await env.EMAIL_USER.put(`push:${email}:${id}`, JSON.stringify(subscription), {
        expirationTtl: 365 * 24 * 60 * 60,
    });
}

export async function deletePushSubscriptions(env: Env, email: string): Promise<void> {
    const prefix = `push:${email}:`;
    const result = await env.EMAIL_USER.list({ prefix, limit: 1000 });
    await Promise.all(result.keys.map(key => env.EMAIL_USER.delete(key.name)));
}

export async function deletePushSubscription(env: Env, email: string, endpoint: string): Promise<void> {
    const id = await sha256(endpoint);
    await env.EMAIL_USER.delete(`push:${email}:${id}`);
}

export async function sendPushNotifications(
    env: Env,
    recipients: string[],
    payload: { title: string; body: string; url: string }
): Promise<void> {
    const vapid = getVapidConfig(env);
    if (!vapid) return;

    webPush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
    const json = JSON.stringify(payload);

    for (const recipient of new Set(recipients.map(v => v.toLowerCase().trim()).filter(Boolean))) {
        const result = await env.EMAIL_USER.list({ prefix: `push:${recipient}:`, limit: 1000 });
        await Promise.all(result.keys.map(async key => {
            const raw = await env.EMAIL_USER.get(key.name);
            if (!raw) return;
            try {
                const subscription = JSON.parse(raw) as StoredPushSubscription;
                await webPush.sendNotification(subscription as unknown as { endpoint: string; keys: { p256dh: string; auth: string } }, json, {
                    TTL: 60 * 60,
                    urgency: 'normal',
                });
            } catch (error: any) {
                const statusCode = error?.statusCode;
                if (statusCode === 404 || statusCode === 410) {
                    await env.EMAIL_USER.delete(key.name);
                } else {
                    console.error(`推送发送失败: ${recipient}`, error);
                }
            }
        }));
    }
}

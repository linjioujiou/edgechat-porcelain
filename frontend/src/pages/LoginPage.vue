<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import store from '../store.js';
import { useCursor } from '../composables/useCursor.js';
import { useI18n } from '../i18n.js';
import HeaderPreferences from '../components/ui/HeaderPreferences.vue';
import { getStoredNativeServerOrigin, isCapacitorAndroid } from '../capacitor-platform.ts';
import { readLoginSubmission } from '../login-submission.ts';
import { loadAuthFonts } from '../auth-fonts.js';
import api from '../api.js';
import LoginVerification from '../components/LoginVerification.vue';

onMounted(loadAuthFonts);

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const loading = ref(false);
const error = ref('');
const verification = ref(null);
const form = reactive({
  serverOrigin: getStoredNativeServerOrigin() || 'https://chat.991780.xyz',
  username: '',
  password: '',
  rememberMe: true
});
const registered = computed(() => route.query.registered === '1');

const usernameInput = ref(null);
const passwordInput = ref(null);
const serverInput = ref(null);
const usernameCursor = ref(null);
const passwordCursor = ref(null);
const serverCursor = ref(null);

useCursor([
  [serverInput, serverCursor],
  [usernameInput, usernameCursor],
  [passwordInput, passwordCursor]
]);

async function submit(event) {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    // Android WebView 的自动填充不一定触发 input 事件，提交时以输入框当前值为准。
    const submitted = new FormData(event.currentTarget);
    const { serverOrigin, credentials } = readLoginSubmission(submitted);
    if (isCapacitorAndroid) {
      await store.configureNativeServer(serverOrigin);
    }
    const configuration = await api.loginVerification();
    if (configuration.enabled) credentials.turnstileToken = await verification.value.verify(configuration.siteKey);
    await store.login(credentials);
    router.push('/');
  } catch (currentError) {
    error.value = currentError.message.startsWith('turnstile_') ? t('verification.failed') : currentError.message === 'native_server_https_required'
      ? t('auth.serverHttpsRequired')
      : currentError.message === 'native_server_unavailable'
        ? t('auth.serverUnavailable')
        : currentError.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="login-page">
    <HeaderPreferences class="login-language-switch" />
    <div class="login-container">
      <div class="pd-deck-stack">
        <div class="pd-deck-ghost pd-deck-ghost--2" aria-hidden="true"></div>
        <div class="pd-deck-ghost pd-deck-ghost--1" aria-hidden="true"></div>
        <div class="pd-deck-card">
          <div class="pd-emblem" aria-hidden="true">
            <svg viewBox="0 0 32 16" fill="none" class="pd-emblem__wave">
              <path d="M2 10.5C6 4.5 10.5 4.5 16 10.5C21.5 16.5 26 11.5 30 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>

          <div class="title-group">
            <p class="brand-kicker">{{ store.site.siteName }}</p>
            <h1 class="welcome-text">{{ t('auth.welcomeBack') }}</h1>
          </div>

          <p v-if="registered" class="success-hint">{{ t('auth.registerSuccess') }}</p>

          <form class="login-form" @submit.prevent="submit">
            <div v-if="isCapacitorAndroid" class="input-wrapper">
              <span ref="serverCursor" class="custom-cursor"></span>
              <input
                ref="serverInput"
                v-model.trim="form.serverOrigin"
                class="login-input"
                :placeholder="t('auth.serverOrigin')"
                autocomplete="url"
                inputmode="url"
                name="serverOrigin"
                required
                type="url"
              />
            </div>
            <div class="input-wrapper">
              <span ref="usernameCursor" class="custom-cursor"></span>
              <input
                ref="usernameInput"
                v-model.trim="form.username"
                class="login-input"
                :placeholder="t('auth.account')"
                autocomplete="username"
                name="username"
                required
                type="text"
              />
            </div>
            <div class="input-wrapper">
              <span ref="passwordCursor" class="custom-cursor"></span>
              <input
                ref="passwordInput"
                v-model="form.password"
                class="login-input"
                :placeholder="t('auth.password')"
                autocomplete="current-password"
                name="password"
                required
                type="password"
              />
            </div>

            <input type="hidden" name="rememberMePresent" value="1" />
            <label class="remember-row">
              <input
                v-model="form.rememberMe"
                class="remember-checkbox"
                name="rememberMe"
                type="checkbox"
                value="1"
              />
              <span>{{ t('auth.rememberMe') }}</span>
            </label>

            <LoginVerification ref="verification" />
            <button class="login-btn" :disabled="loading" type="submit">
              {{ loading ? t('auth.signingIn') : t('auth.signIn') }}
            </button>

            <p v-if="error" class="error-text">{{ error }}</p>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  background-color: var(--pd-canvas, #f7f5f0);
  position: relative;
  overflow: hidden;
}

.login-container {
  width: 100%;
  max-width: 410px;
  position: relative;
  z-index: 1;
}

.pd-deck-stack {
  position: relative;
  padding-bottom: 20px;
}

.pd-deck-ghost {
  position: absolute;
  top: 12px;
  background: var(--pd-surface, #ffffff);
  border: 1px solid var(--pd-hairline, #dad7d0);
  border-radius: var(--pd-radius-card, 26px);
  pointer-events: none;
}

.pd-deck-ghost--1 {
  left: 14px;
  right: 14px;
  bottom: 10px;
  z-index: 1;
}

.pd-deck-ghost--2 {
  left: 28px;
  right: 28px;
  bottom: 0;
  z-index: 0;
  opacity: 0.72;
}

.pd-deck-card {
  position: relative;
  z-index: 2;
  background: var(--pd-surface, #ffffff);
  border: 1px solid var(--pd-hairline, #dad7d0);
  border-radius: var(--pd-radius-card, 26px);
  box-shadow: var(--pd-shadow-card, 0 6px 18px rgba(17, 17, 17, 0.04));
  padding: 32px 26px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.pd-emblem {
  position: relative;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--pd-surface, #ffffff);
  border: 1px solid var(--pd-hairline, #dad7d0);
  box-shadow: var(--pd-shadow-subtle, 0 1px 2px rgba(17, 17, 17, 0.04));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 22px;
  color: var(--pd-ink, #111111);
}

.pd-emblem__wave {
  position: relative;
  z-index: 1;
  width: 30px;
  height: 16px;
}

.title-group {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 26px;
}

.brand-kicker {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--pd-secondary, #6e6c67);
}

.welcome-text {
  font-family: var(--pd-font-serif);
  font-size: 32px;
  font-weight: 500;
  line-height: 1.12;
  letter-spacing: -0.025em;
  color: var(--pd-ink, #111111);
  margin: 0;
}

.success-hint {
  width: 100%;
  padding: 10px 14px;
  border-radius: 14px;
  background: var(--pd-chip-sage, #dce5d4);
  color: var(--pd-chip-sage-ink, #3f5a38);
  font-size: 13px;
  font-weight: 500;
  margin: 0 0 18px;
  text-align: center;
}

.login-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.input-wrapper {
  position: relative;
  width: 100%;
}

.custom-cursor {
  display: none;
}

.login-input {
  width: 100%;
  height: 50px;
  padding: 0 16px;
  border-radius: var(--pd-radius-control, 14px);
  border: 1px solid var(--pd-hairline, #dad7d0);
  background: var(--pd-canvas, #f7f5f0);
  font-size: 15px;
  font-weight: 400;
  color: var(--pd-ink, #111111);
  outline: none;
  transition: border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease;
}

.login-input::placeholder {
  color: var(--pd-tertiary, #a3a09a);
}

.login-input:focus {
  border-color: var(--pd-ink, #111111);
  background: var(--pd-surface, #ffffff);
  box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.08);
}

.remember-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 36px;
  padding: 2px 2px 0;
  color: var(--pd-secondary, #6e6c67);
  font-size: 14px;
  cursor: pointer;
  user-select: none;
}

.remember-checkbox {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--pd-ink, #111111);
  cursor: pointer;
  flex-shrink: 0;
}

.login-btn {
  width: 100%;
  height: 52px;
  margin-top: 8px;
  border: 1px solid var(--pd-ink, #111111);
  border-radius: var(--pd-radius-pill, 9999px);
  background: var(--pd-ink, #111111);
  color: var(--site-on-action, #f7f5f0);
  font-size: 16px;
  font-weight: 500;
  letter-spacing: -0.01em;
  cursor: pointer;
  transition: transform 140ms ease, background-color 140ms ease, opacity 140ms ease;
}

.login-btn:hover:not(:disabled) {
  background: var(--pd-ink-hover, #262522);
}

.login-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.login-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error-text {
  font-size: 13px;
  padding: 10px 14px;
  border-radius: 14px;
  background: var(--pd-danger-soft, #f6e4e0);
  color: var(--pd-danger, #a83c2f);
  margin: 2px 0 0;
  text-align: center;
}

.login-language-switch {
  position: absolute;
  top: max(18px, env(safe-area-inset-top));
  right: max(18px, env(safe-area-inset-right));
  z-index: 2;
  color: var(--pd-ink, #111111);
}
</style>

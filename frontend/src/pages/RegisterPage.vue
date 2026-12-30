<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api.js';
import store from '../store.js';
import { useCursor } from '../composables/useCursor.js';
import { useI18n } from '../i18n.js';
import HeaderPreferences from '../components/ui/HeaderPreferences.vue';
import { loadAuthFonts } from '../auth-fonts.js';

onMounted(loadAuthFonts);

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const loading = ref(false);
const validating = ref(false);
const error = ref('');
const invite = ref(null);

const form = reactive({
  username: '',
  displayName: '',
  password: '',
  confirmPassword: ''
});

const token = computed(() => String(route.params.token || '').trim());

const usernameInput = ref(null);
const displayNameInput = ref(null);
const passwordInput = ref(null);
const confirmPasswordInput = ref(null);
const usernameCursor = ref(null);
const displayNameCursor = ref(null);
const passwordCursor = ref(null);
const confirmPasswordCursor = ref(null);

useCursor([
  [usernameInput, usernameCursor],
  [displayNameInput, displayNameCursor],
  [passwordInput, passwordCursor],
  [confirmPasswordInput, confirmPasswordCursor]
], invite);

async function loadInvite() {
  validating.value = true;
  error.value = '';
  try {
    const payload = await api.getRegisterInvite(token.value);
    invite.value = payload.invite;
    if (payload.site) {
      store.setSite(payload.site);
    }
  } catch (currentError) {
    error.value = currentError.message;
  } finally {
    validating.value = false;
  }
}

async function submit() {
  if (form.password !== form.confirmPassword) {
    error.value = t('auth.passwordMismatch');
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    // 确认密码只用于本地一致性校验，不能作为注册字段发送给后端。
    await api.registerWithInvite(token.value, {
      username: form.username,
      displayName: form.displayName,
      password: form.password
    });
    router.push({ name: 'login', query: { registered: '1' } });
  } catch (currentError) {
    error.value = currentError.message;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadInvite();
});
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
            <span class="pd-emblem__dot"></span>
            <svg viewBox="0 0 32 16" fill="none" class="pd-emblem__wave">
              <path d="M2 10.5C6 4.5 10.5 4.5 16 10.5C21.5 16.5 26 11.5 30 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>

          <div class="title-group">
            <p class="brand-kicker">{{ store.site.siteName }}</p>
            <h1 class="welcome-text">{{ t('auth.welcomeBack') }}</h1>
          </div>

          <p v-if="validating" class="info-text">{{ t('auth.validatingInvite') }}</p>
          <p v-else-if="invite?.note" class="info-text">{{ t('auth.invitationNote', { note: invite.note }) }}</p>
          <p v-if="error" class="error-text">{{ error }}</p>

          <form v-if="invite" class="login-form" @submit.prevent="submit">
            <div class="input-wrapper">
              <span ref="usernameCursor" class="custom-cursor"></span>
              <input
                ref="usernameInput"
                v-model.trim="form.username"
                class="login-input"
                :placeholder="t('auth.username')"
                autocomplete="username"
                type="text"
              />
            </div>
            <div class="input-wrapper">
              <span ref="displayNameCursor" class="custom-cursor"></span>
              <input
                ref="displayNameInput"
                v-model.trim="form.displayName"
                class="login-input"
                :placeholder="t('auth.displayName')"
                autocomplete="nickname"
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
                autocomplete="new-password"
                type="password"
              />
            </div>
            <div class="input-wrapper">
              <span ref="confirmPasswordCursor" class="custom-cursor"></span>
              <input
                ref="confirmPasswordInput"
                v-model="form.confirmPassword"
                class="login-input"
                :placeholder="t('auth.confirmPassword')"
                autocomplete="new-password"
                type="password"
              />
            </div>

            <button class="login-btn" :disabled="loading" type="submit">
              {{ loading ? t('auth.registering') : t('auth.completeRegistration') }}
            </button>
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

.login-language-switch {
  position: absolute;
  top: max(18px, env(safe-area-inset-top));
  right: max(18px, env(safe-area-inset-right));
  z-index: 2;
  color: var(--pd-ink, #111111);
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
  margin-bottom: 20px;
  color: var(--pd-ink, #111111);
}

.pd-emblem__dot {
  position: absolute;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--pd-terracotta, #d9714e);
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
  margin-bottom: 22px;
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

.info-text {
  width: 100%;
  font-size: 13px;
  color: var(--pd-secondary, #6e6c67);
  background: var(--pd-bubble, #eceae5);
  border-radius: 14px;
  padding: 10px 14px;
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
  width: 100%;
  font-size: 13px;
  padding: 10px 14px;
  border-radius: 14px;
  background: var(--pd-danger-soft, #f6e4e0);
  color: var(--pd-danger, #a83c2f);
  margin: 0 0 14px;
  text-align: center;
}
</style>

import { onBeforeUnmount, ref } from 'vue';

const ERROR_TEXT = {
  'not-allowed': '麦克风权限没开，请在系统设置里允许',
  'service-not-allowed': '语音识别服务不可用',
  'no-speech': '没听到声音，靠近一点再说',
  'audio-capture': '没找到可用的麦克风',
  network: '语音服务连不上，先手动输入吧',
  aborted: ''
};

export function isSpeechSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function useSpeechToText() {
  const listening = ref(false);
  const interim = ref('');
  const error = ref('');
  const supported = isSpeechSupported();

  let recognition = null;
  let onFinal = null;

  function start(callback) {
    if (typeof window === 'undefined') return false;
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      error.value = '这个浏览器不支持语音输入，可用键盘上的听写';
      return false;
    }
    if (listening.value) return true;
    onFinal = callback;
    error.value = '';
    recognition = new Ctor();
    recognition.lang = 'zh-CN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      listening.value = true;
    };
    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalText += transcript;
        else interimText += transcript;
      }
      interim.value = interimText;
      if (finalText && onFinal) onFinal(finalText.trim());
    };
    recognition.onerror = (event) => {
      error.value = ERROR_TEXT[event.error] ?? '语音识别中断了，再试一次';
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
        listening.value = false;
      }
    };
    recognition.onend = () => {
      listening.value = false;
      interim.value = '';
    };
    try {
      recognition.start();
      return true;
    } catch (err) {
      listening.value = false;
      error.value = '语音识别启动失败，再试一次';
      return false;
    }
  }

  function stop() {
    try {
      recognition?.stop();
    } catch (err) {
      // 忽略已停止的识别器
    }
    listening.value = false;
    interim.value = '';
  }

  function toggle(callback) {
    if (listening.value) {
      stop();
      return false;
    }
    return start(callback);
  }

  onBeforeUnmount(stop);

  return { listening, interim, error, supported, start, stop, toggle };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { isSpeechSupported } from '../src/composables/useSpeechToText.js';
import { appendSpeechText } from '../src/utils/speechText.js';

test('语音追加文本自动补逗号，空文本不改动', () => {
  assert.equal(appendSpeechText('', '哑铃卧推'), '哑铃卧推');
  assert.equal(appendSpeechText('哑铃卧推', '四组'), '哑铃卧推，四组');
  assert.equal(appendSpeechText('哑铃卧推。', '四组'), '哑铃卧推。四组');
  assert.equal(appendSpeechText('哑铃卧推', ''), '哑铃卧推');
});

test('语音识别支持检测', () => {
  const original = globalThis.window;
  try {
    delete globalThis.window;
    assert.equal(isSpeechSupported(), false);
    globalThis.window = {};
    assert.equal(isSpeechSupported(), false);
    globalThis.window = { SpeechRecognition: function () {} };
    assert.equal(isSpeechSupported(), true);
    globalThis.window = { webkitSpeechRecognition: function () {} };
    assert.equal(isSpeechSupported(), true);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

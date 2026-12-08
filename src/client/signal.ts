/** Estado compartilhado entre módulos da home: nível da voz captada (0–1) no "Teste com a sua voz". */
export const voice = { on: false, level: 0 };

/** Liga/desliga a captura e avisa quem estiver ouvindo (evento "jwl:voice" na janela). */
export const setVoice = (on: boolean): void => {
  voice.on = on;
  if (!on) voice.level = 0;
  dispatchEvent(new Event('jwl:voice'));
};

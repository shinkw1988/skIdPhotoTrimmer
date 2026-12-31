// =========================================================================
// 証明写真サイズプリセット定義
// =========================================================================
const PRESETS = {
  resume: {
    name: '履歴書・一般',
    label: '履歴書 30×40mm (3:4)',
    ratioW: 3,
    ratioH: 4,
    highWidth: 900,
    highHeight: 1200,
    webWidth: 450,
    webHeight: 600,
    filename: 'id_photo_resume_3x4'
  },
  passport: {
    name: 'パスポート（マイナカード）',
    label: 'パスポート（マイナカード） 35×45mm (7:9)',
    ratioW: 35,
    ratioH: 45,
    highWidth: 1050,
    highHeight: 1350,
    webWidth: 490,
    webHeight: 630,
    filename: 'id_photo_passport_35x45'
  },
  license: {
    name: '運転免許証',
    label: '運転免許証 24×30mm (4:5)',
    ratioW: 24,
    ratioH: 30,
    highWidth: 960,
    highHeight: 1200,
    webWidth: 480,
    webHeight: 600,
    filename: 'id_photo_license_24x30'
  },
  square: {
    name: '正方形',
    label: '正方形 (1:1)',
    ratioW: 1,
    ratioH: 1,
    highWidth: 1080,
    highHeight: 1080,
    webWidth: 600,
    webHeight: 600,
    filename: 'id_photo_square_1x1'
  }
};

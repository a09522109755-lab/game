# 月影千花 ｜ Tsukikage Senka

以 Phaser 3、Canvas 和 Web Audio 製作的和風縱向彈幕射擊遊戲。玩家操控巫女花守澪，平時自動散射，按住 Shift 可低速移動並集中火力。

開發入口　[代理規範](AGENTS.md) ｜ [遊戲設計](GAME_DESIGN.md) ｜ [美術方向](ART_DIRECTION.md) ｜ [品質與驗收](QUALITY_STANDARD.md) ｜ [開發進度](ROADMAP.md)

## 目前進度

| 版本 | 試玩入口 | 已完成的內容 |
| --- | --- | --- |
| **兩關連戰** | [dist/campaign.html](dist/campaign.html) | 黃昏神社 → 關卡結算 → 迷霧竹林 → 兩關總結。[交接與實測](docs/campaign/README.md) |
| 第一關「黃昏神社」v0.3.1 | [dist/index.html](dist/index.html) | 17 組敵人編隊、五級局內火力、擦彈、炸彈、狐嫁四式、真身解放演出與結算存檔 |
| 第三階段 3.3E+2「迷霧竹林」 | [dist/sync.html](dist/sync.html) | [四種樂器道中試作](docs/ensemble/README.md)（四種樂器妖怪像素候選圖）、連續挑戰、三味線付喪神五個戰鬥姿態、七段雙層音樂戰、千櫻結界、三段終式、獨立尾聲與跳段練習 |

單關入口仍可分開遊玩。第二關已可從道中打到終曲。三味線付喪神已使用原創角色立繪，未設定姓名或劇情。終曲音樂採原曲樂句暫接，待替換專屬配樂。大廳可選花守澪、查看永久強化及使用金幣購買。詳見[第四階段實測與截圖](docs/hall/README.md)。

## 直接試玩

**要從頭連玩兩關，請開啟 `dist/campaign.html` 並選「兩關連戰」。** 神社過關後約 5.2 秒自動出發，也可按 Enter 提早前往。Power、分數和擦彈原值接續，生命與 X 不足 3 命、2 次時補到下限，超過則保留。竹林道中請拾取 P，滿級後每點 P 可得 200 分。詳見[連戰精修、截圖與實測](docs/encore/README.md)。竹林重試會回到進入竹林時的資源，返回標題或重新載入會結束本局。

下載儲存庫的 ZIP 並解壓縮，以桌面版 Chrome 或 Edge 開啟上表中的任一 HTML。三個檔案都已內嵌圖片、音樂和程式。若在 GitHub 只下載單一檔案，請使用檔案頁面的 **Download raw file**。根目錄的 `index.html` 和 `sync/index.html` 是建置模板。

## 從原始碼啟動

建議使用 Node.js 22.12 以上及 npm。`npm start` 使用 Python 3 的 `python` 指令提供本機靜態服務。

```sh
git clone https://github.com/a09522109755-lab/game.git
cd game
npm ci
npm run build:all
npm start
```

- 兩關連戰開啟 [http://localhost:3000/campaign.html](http://localhost:3000/campaign.html)
- 第一關開啟 [http://localhost:3000/](http://localhost:3000/)
- 第二關開啟 [http://localhost:3000/sync.html](http://localhost:3000/sync.html)

若系統只提供 `python3`，可用 `python3 -m http.server 3000 -d dist` 取代最後一步。修改原始碼後請重新建置，再重新整理網頁。只改單一版本時可執行 `npm run build:campaign`、`npm run build` 或 `npm run build:sync`。

## 專案結構

| 路徑 | 用途 |
| --- | --- |
| `campaign/` | 連戰入口、跨關資源、第二關音訊與 HUD 轉接 |
| `src/` | 第一關主程式、戰鬥模擬、碰撞、彈幕、音訊、存檔與演出 |
| `src/characters/` | 可操控角色定義、射擊方式及繪製模組 |
| `assets/` | 第一關與共用的精靈、立繪、背景、字型、Ogg 配樂及授權文件 |
| `Shiromuku.png`、`Yugiri-Moonlight.png` | 狐嫁與夕霧的高解析度立繪原圖 |
| `music/` | 第一關的樂譜及離線編曲、渲染工具 |
| `sync/` | 第二關獨立入口、曲目時間軸、音訊時鐘、戰鬥、測試與竹林背景 |
| `sync/audio/` | 一般戰〈In-Scale Tsugaru〉和 Boss 戰〈Ritual of the In Scale〉的 MP3 |
| `tests/` | 第一關、角色擴充、存檔及平衡測試 |
| `build.js`、`sync/build.js` | 用 esbuild 分別建立三份離線遊戲 |
| `package.json`、`package-lock.json` | npm 指令、相依套件與鎖定版本 |
| `dist/` | 可直接開啟的三份單檔遊戲 |

更多細節見 [架構說明](ARCHITECTURE.md)、[兩關平衡紀錄](BALANCE.md) 和 [第二關音樂同步與測試指南](sync/README.md)。

## 操作

| 按鍵 | 功能 |
| --- | --- |
| 方向鍵或 WASD | 移動 |
| Shift | 低速集中射擊並顯示受擊判定點 |
| X | 第一關炸彈，第二關發動「花符・千櫻結界」 |
| Esc | 暫停或繼續 |
| T | 第二關獨立版開啟時間軸，選段或輸入秒數 |
| F2 | 第二關獨立版切換拍點、攻擊派送時間與彈量監測 |
| Z 或 Enter | 第一關選單確認。第二關可略過登場，空白鍵也可略過 |

## 第二關獨立版試玩

**想直接試最後一戰，選「終式試演」**。以 Lv.5 從 175.050 秒的靜寂段開始，179.310 秒亮出符卡，182.150 秒進入終式。預設可受傷，按 T 可另選無傷或低火力練習。

選「連續挑戰」從竹林出發。道中約 60 秒，接著有 6.4 秒的登場演出。生命、必殺次數、Power、分數、擦彈與位置都會帶入 Boss 戰。想單練約 3 分 40 秒的音樂戰可選「Boss 練習」。預設 5 命、3 次必殺、Lv.2，道中拾取 P，Boss 戰以有效傷害及破防累積 Power。

按 X 立即清彈。0.7 秒切入後，結界在 5 秒內最多攔截 16 枚敵彈，轉成追蹤花瓣。啟動保護只到第 0.8 秒，花瓣用完仍需閃避。右側顯示剩餘時間與攔截數。

前六段提早擊破可減輕後續攻勢。第七段「絕弦『百鬼踏破・三千夜』」共用 2,660 HP，從爆發進入激戰，最後是帶金邊通道的決勝彈列。擊破才會進入約 4.6～4.95 秒的謝幕。首輪 45.455 秒後若仍有血量，只延續決勝樂句。終式內攔截後的追蹤花瓣每枚傷害提高至 14。

正式預設為「3.3E+2 雙層演奏」。沿用 [3.3E](https://github.com/a09522109755-lab/game/commit/42ef2fd) 的音樂、樂句與終曲演出。連奏持續限制走位，23 個特殊重拍另有強拍招式。前六段破防後喘息 1.25 秒再返奏，每擊破三條血補一次必殺。連續挑戰、Boss 練習和終式試演都使用 2,660 HP。只有在 T 面板勾選「終式短版試打」並跳段才會改用 380 HP，返回標題後恢復正式設定。

按 T 切換難度。另保留 3.3E+1 優化、3.2 原始、3.3E 原版、3.4 標準和高難度測試，切換時自動帶入對應生命與必殺次數。可再調整練習資源、單一事件層、無傷練習或生存勝利條件，按「跳至此處試玩」重開。按 F2 可在戰鬥中檢查派送時間。建議比較 24.495 秒的鼓環、104.040 秒起的攻答與 182.150 秒的終曲。音量與校正沿用第二關獨立設定，試玩不影響第一關存檔。

[登場大圖](docs/3.3E-plus1/arrival.png) ｜ [兩關實戰對照](docs/3.3E-plus2/compare.png) ｜ [動作素材與實拍](docs/3.3E-plus2/poses.png) ｜ [強拍與逐秒紀錄](docs/3.3E-plus2/README.md) ｜ [難度與測試紀錄](BALANCE.md)

要預覽其他原圖，按 T 展開「本機立繪預覽」，選取 PNG、WebP 或 JPEG，再由一般戰 58 秒附近進場。預覽只影響本頁的大圖演出，場上維持[透明戰鬥小立繪](sync/shamisen-sprite.png)，不會上傳或存入遊戲。

## 大廳與永久強化

進入連戰或神社後可直接出陣。點選角色姓名確認出陣角色。上下鍵或 W、S 移動選項，Z 或 Enter 確認。左右鍵切換出陣與強化區。點選強化列立即扣款購買一級，金幣不足或滿級不扣款。升級在下次出陣生效，詳見[數值表](BALANCE.md#第四階段)。

判讀橙色虛線與倒數環，預警一出現就可以側移。衝鋒者鎖定後不轉彎。兩關連戰的神社和竹林分別結算，第一關死亡也能領取金幣。竹林死亡重試不重發同一隻怪的獎勵。獨立竹林是調試和練習入口，固定用練習初值，不動大廳存檔。

## 第一關玩法與存檔

在日落前，神社的石燈籠接連飛離參道。巫女花守澪得追上一位戴著狐面、身穿白無垢的新娘，找出黃昏停滯的原因。

擊破敵人後，靠近「P」即可吸收 5、10 或 20 點 Power。前三式各擊破一次也會掉落一枚 20 點的金色「P」。掉落物會慢慢向你靠攏，但超出畫面就會消失。火力只在本局有效，受傷不降級，重新開局會歸零。

| 火力 | 所需累計 Power | 每輪發射 | 變化 |
| --- | --- | --- | --- |
| Lv. 1 | 0 | 4 | 散射清場，按住 Shift 集中射擊 |
| Lv. 2 | 20 | 5 | 增加中央金色高速彈 |
| Lv. 3 | 85 | 7 | 增加兩側外翼攻擊 |
| Lv. 4 | 180 | 9 | 兩枚浮游砲，散射時瞄準前方最近的敵人 |
| Lv. 5 | 315 | 11 | 四枚浮游砲，集中時收回身旁 |

未升級開場有五點生命、三枚炸彈。擦過敵彈一次得 200 分，擦彈與通關不再給金幣。普通、音樂、衝鋒、精英小怪分別給 3、5、8、15 枚，重疊時只取最高一種。死亡或通關時自動結算。從暫停選單放棄或重新挑戰會捨棄本局。避開移動中的敵人，留意戰場底部標記對準 Boss。藍色的延遲轉向環在發射約一秒後折彎。終式中，金色彈列之間有一條左右移動的通道。觀察前方幾列，提早移動。

存檔鍵為 tsukikage.v1，使用瀏覽器 localStorage。預覽網址和本機檔案各自儲存。請避免無痕模式及清除網站資料。沿用同一網址與瀏覽器即可繼承舊檔。離線遊玩請保留原始檔名與路徑，瀏覽器可能依檔案隔離存檔。

## 測試

```sh
npm test
npm run test:sync
npm run test:campaign
node tests/balance.js 100
```

前兩個指令分別執行第一關與角色測試、第二關音樂同步測試。第三個指令驗證連戰及大廳，第四個以三種路線各模擬 100 局。

執行一般遊戲和 npm 建置時可直接使用現有音檔。若需重做配樂、分析拍點或跑瀏覽器測試，可在 Python 虛擬環境中執行 `python -m pip install -r requirements-dev.txt`。瀏覽器測試另需 Chromium，可執行 `python -m playwright install chromium`，接著執行 `python sync/browser_test.py`。

### 保存改前與改後的實拍

建置兩關並完成上述 Playwright 安裝後，在專案根目錄執行下列步驟。每次使用新的紀錄名稱。

```sh
python sync/browser_test.py --review before
# 在此實作授權的變更，再重新建置
npm run build:all
python sync/browser_test.py --review after --compare before
```

以瀏覽器開啟 `test-results/after/index.html`，查看兩關實拍、前後對照、彈量與路線差異。自動化紀錄不代表真人評分。跳段、第一關指定招式、效能指標和停止條件見 [品質標準](QUALITY_STANDARD.md)。

## 第一關素材與音樂工具

- assets/title.webp 和 shrine.webp 是原創生成插畫，unit0、unit2、unit3 依序為澪、燈籠及狐面，unit1 是舊版 Boss。spirit0 到 spirit2 依序為傘妖、紙鶴及鬼面，狐嫁和真身的立繪分別為 veil.webp 和 yugiri.webp，戰鬥圖為 bride.png 和 unbound.png。試玩版使用像素風單幀透明精靈圖搭配程式動態，後續可沿用同名圖檔替換，或在 render.js 的 sprite 函式改用動畫圖集。標題字型摘自馬善政毛筆楷書，授權見 assets/OFL.txt。
- 音樂為內嵌的 Ogg Vorbis 立體聲，建議使用支援此格式的最新版 Chromium 或 Firefox。替換 assets 下的 shrine.ogg、rite1.ogg 至 rite3.ogg、unseal.ogg 或 moon.ogg 後執行 npm run build 即可。也可修改 src/music.js 的 tracks 對應到支援跨來源讀取的音樂網址，該曲須連線播放。unseal.ogg 是與面具破裂同步的 5 秒單次音軌，其餘請使用首尾銜接的循環檔。
- 《風過御神木》為 D 小調 168 BPM，共 20 小節。《狐火點燈》為 E 小調 180 BPM，共 36 小節。原創譜面在 music/score.py。只有要重新編曲時才需 Python、NumPy、SciPy、FFmpeg、libfluidsynth.so.3 和 TimGM6mb.sf2（Tim Brechbill、David Bolton，GPL-2，Debian 套件 timgm6mb-soundfont，音色庫未隨附）。執行 python music/render.py 產生關卡曲與原版狐火主題。執行 python music/wedding.py 產生四式編曲與解放音軌，可用 SOUNDFONT 環境變數指定其他 GM 音色庫。

Phaser 授權見 [Phaser-LICENSE.md](assets/Phaser-LICENSE.md)，標題字型授權見 [OFL.txt](assets/OFL.txt)。

# 驗收流程與完成條件

可先看 [兩關實測與截圖範例](docs/quality/README.md)。依 [代理規範](AGENTS.md) 設定目標與預算。每輪保存可重現的失敗及修正證據。任何「通過」需指出涵蓋範圍，未測與待真人驗收分欄記錄。

## 1　建立可重現基準

在 Git 根目錄操作，使用 Node.js 22.12 以上、Python 3.10 以上。依 [README](README.md) 安裝鎖定依賴。瀏覽器測試只需要 Python Playwright 及 Chromium，可在虛擬環境中執行 `python -m pip install playwright` 和 `python -m playwright install chromium`。優先使用系統 `chromium`，其次使用 Playwright 安裝版本。不要使用 Python 最佳化模式，測試需要斷言。

```sh
git status --short --branch
git rev-parse HEAD
npm test
npm run test:sync
npm run build:all
git diff --stat -- dist
python sync/browser_test.py --review base01
# 保存基準後才開始改動，完成後跑對應測試並重建
npm run build:all
python sync/browser_test.py --review check01 --compare base01
```

若原工作樹有待保存的 dist 或其他工作，先隔離基準，切勿直接蓋過。第一次重建若有非預期差異先追查。每輪給新的英數、連字號或底線名稱。對照需使用相同瀏覽器版本、模式、秒數及順序。保留兩個同層目錄，直接開啟 `test-results/check01/index.html`。上半兩關並列，下半改前與改後成對，末段有 CSV 逐行差異。點圖檢視原尺寸。

### 選擇最低有效測試

| 變更範圍 | 依風險增加的驗證 |
| --- | --- |
| 純文件 | 核對原始碼、相對連結、指令與 `git diff --check`。改動測試工具時真跑對應路徑 |
| 第一關戰鬥、角色、存檔 | `npm test`。平衡改動另跑 `node tests/balance.js 100`。進入正式頁實操，包含可受傷和死亡或通關結算。共用層需回歸兩關 |
| 第二關或共用戰鬥 | `npm run test:sync`、`python sync/browser_test.py`，含按鍵、重試、過場、交接、跳段、校正與事件隔離。戰鬥改動加上改前及改後的 `--review` |
| 立繪、彈圖、特效 | `python sync/browser_test.py --screenshots test-results/art01` 及兩關實拍。按 [美術方向](ART_DIRECTION.md) 人工核對角色、蓄力、動作、視認與遮擋 |
| 音樂、時鐘或譜面 | `python sync/browser_test.py --full` 即時播完 Boss 七段，檢查六次轉段。另用 `--review sample01 --at 45.65` 指定改動附近，聽感待真人驗收 |
| 終式、X 或勝利條件 | `python sync/browser_test.py --finale` 測短版隔離、正式 2,660 HP、三次 X、尾聲暫停與結算。再驗證未擊破仍續奏 |

瀏覽器指令自啟臨時 127.0.0.1 服務，載入後切離線，以獨立資料區執行。無需事先啟動 npm start。逐項執行，避免錄影、其他瀏覽器測試和重建影響效能。

## 2　指定場景並讀取證據

```sh
# 第二關 T 面板的起點秒數。約三秒後截圖，最多七個起點
python sync/browser_test.py --review phrases01 --at 0 12.4 24 69.3 103.3 175.05 181.5
# 第一關選第四式，第二關觀察蓄勢和決勝
python sync/browser_test.py --review late01 --replay-phase 4 --at 177.3 215
# 只需要無畫面量測時
node sync/measure.js test-results/data01
```

- 預設取兩份正式 HTML。第一關由標題進入，Shift、左右折返、17／33／49 秒按 X，觀察第一式開始後約四秒。依實時按鍵與自然掉落，生命和 Power 可能不同。提前死亡視為取景失敗，保留紀錄，不開無傷補拍。
- 第一關沒有正式跳段。選 `--replay-phase 1` 至 `4` 會在記憶體中以 esbuild 加入既有 `tests/replay.js`，種子 1、預測走位，自首幀跑到該式後截圖。只攔截本輪神社頁，未寫入 dist。此圖可作姿態重現，不能當正式頁操作證據。
- 第二關預設 T 跳 0、45.65、203.35 秒，duet、零校正、可受傷、無生存及短版，按 Shift 並讀取 F2。用 `--at` 開始於指定事件前約 1.5 秒。跳段有約 12 秒預演及非零起點 100 幀保護，不代表連戰。正式試玩請由「連續挑戰」開始。
- `review.json` 記錄 HEAD、工作樹清單、兩份 HTML 的 SHA-256、Chromium 版本、取樣設定、截圖檔名、HUD、事件與長幀。失敗回傳非零，保留已取得的資料。啟動失敗可能沒有報告，查終端錯誤。未提交修改只記檔名，重建歷史需另保留提交或差異檔。
- 四份 CSV 由現有 Node 模擬產生，與瀏覽器短取樣分開。未指定目錄時寫入 `test-results/measure/`，同名檔可覆寫。歷史版本表留在 [3.3E+2](docs/3.3E-plus2/README.md)。`density` 與 `per-second` 記錄無輸出的新增量、每秒有發射的幀數、平均、峰值及下方壓力。第一關每式四輪，第二關首輪，離場後取樣。F2 峰值在離場前，可能較高。`accents` 記特殊拍與再爆。`routes` 列可受傷路線的擊破、受擊、X 使用、起訖資源和終式秒數。空白可能為未破、未到達或不適用，需同看結束時間。關卡路線秒數各自由曲首或關卡開始計。

## 3　如何判定

1. **可跑性**　相關測試全數通過。瀏覽器無未捕捉例外、console error、請求失敗或 HTTP 4xx／5xx。檔案雜湊、來源、範圍與實際入口一致。禁止以測試包取代正式建置。
2. **同步**　F2 取樣需有事件。觀察預定秒與實際派送秒之差，零校正沿用全曲測試的 200 ms 失敗界線。樣本內特殊重拍須看到對應的 Kick 或 Sub。F2 只含最近事件與有名稱的最新列，跳段首 50 ms 不強求特定起音。這是故障檢查，並非可接受的聽感延遲。查異常需對照長幀、預警、實際裝置與真人聽審。
3. **效能**　目標 60 FPS。記錄 Canvas 左上 Boss 標題每次繪製的間隔、平均 FPS、P95、最長幀和超過 33.33／50 ms 的次數。量測排除截圖本身，包含戰鬥特效。若低於 55 FPS 或反覆出現超過 50 ms 的長幀，在相同條件再測一次並列出風險。這是排查提示，無頭瀏覽器不能代表實體螢幕，短取樣不能證明全曲穩定。
4. **戰鬥與視覺**　核對普通、強拍、休止、返奏、終式，檢查實際閃避缺口、轉向預警、密集時的操作位置和資源。與基準比對平均下方彈量、固定路線與預測路線，解釋非預期差異。不得以單一峰值、無傷、預測路線或待機像素符合率定案。待機抽樣沿用兩次 >85% 的存在性檢查。
5. **真人驗收**　記錄版本、裝置與音訊輸出、校正、入口與資源、發生秒數、玩家當時想做什麼、看見與聽見什麼、受擊或施放 X 的原因。未取得試玩回報前，兩關難度對齊、樂句感染力、角色辨識與動作質感均標「待真人驗收」。

交付列明「已驗證／有風險／未執行／待真人驗收」，附可復現的指令、版本與實拍。任何自動化失敗先確定是工具、環境或遊戲問題，再依 [迭代上限](AGENTS.md) 處理。

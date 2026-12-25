# 兩關連戰驗收

## 初始整合

以 `9fdbabd` 為改前基準，本機保留 `backup/campaign-9fdbabd` 與 `test-results/campaign/base/`。神社、竹林兩份舊 HTML 的 SHA-256 依序為 `c0d8825d4b2082dfda9163184a711c55f2fb1df6c4ece8fa51cc591c86ac6c4d` 和 `549431c5f233268431736eae70837bc5e7997d1021045746bda895bb0147cbc4`。

- 同一份提交保存連戰入口、關卡快照、竹林音訊控制器、共用標題及三份建置。未調整曲目、戰鬥參數、素材或敵人配置。
- 初驗通過神社及共用 22 項、竹林 42 項和連戰 4 項。正式頁離線啟動、按鍵、暫停及重新挑戰正常。完整重播首次經 Playwright 轉送 32 MiB 測試頁超過 8 秒，改由同一個本機測試伺服器供應記憶體內測試版，已確認通過換關。正式版未內嵌重播。
- 進度存檔時已驗證原值交接，下一步核對七段、尾聲、重試和獨立版瀏覽器回歸。測試傳輸問題用過一輪修正，遊戲邏輯尚未修正。後續以本頁最新紀錄為準。

## 重現

在根目錄依 [README](../../README.md) 安裝依賴與 [Playwright](../../QUALITY_STANDARD.md)。逐一執行，使用新的輸出目錄。

```sh
npm run build:all
npm test
npm run test:sync
npm run test:campaign
python sync/browser_test.py --campaign test-results/campaign/full
python sync/browser_test.py --campaign-retry test-results/campaign/retry
python sync/browser_test.py
python sync/browser_test.py --review campaign-check
```

兩個連戰指令都先在正式 `campaign.html` 做離線按鍵檢查，再啟動限測試使用的輸入重播。完整模式按真實時間播放，神社掉落種子 1，每六幀依現有預測器移動，保留傷害，不開 X，不跳段。重試模式僅加速神社的模擬步數，測暫停、X、死亡與重試時竹林仍由音訊驅動。兩者皆以隔離存檔執行。重播驗證流程與數值，不能代表真人難度。

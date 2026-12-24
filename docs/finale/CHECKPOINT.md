# 終式精修進度

本機 main 最新遊戲提交 a0a9d3e。三輪開發額度已用完。恢復時先核對 git status、git log、下列記錄及 test-results/fair/v3 內的結果，僅做未結案的驗收。不得再調參或重跑已完成的迭代。

| 節點 | 程式與實拍位置 | 已完成和檢查結果 | 當時的下一步 |
| --- | --- | --- | --- |
| 原版 | backup/pre-finale-038402b、038402b。before/waves、base 和 test-results/fair-base | 原版 58 項通過。確認 8 個起點均有無傷路線，續奏通道波次有 66 個中心受阻樣本 | 修正交疊和換邊 |
| 測試工具 | 0eea65c | 補延遲觀察、預測、真實物理重演、固定靶與連續取景 | 保留相同測法 |
| 初版 | 本機 checkpoint/finale-v1，4c5d08a，v1/ | 換邊和避讓套用到首輪及續奏。兩輪中心受阻歸零，A、B 都 8/8。第二關 34/36，連戰陣亡、Lv.4 用時 45.233 秒。實播與三次 X 謝幕通過。另一次待機取樣只比對到 38.9%，未通過。未採用 | 檢查追擊時穿越外側彈列 |
| 修正一 | 本機 checkpoint/finale-v2，85141cf，v2/ | 外側窄縫試作。全波實播通過，A、B 都 8/8。第二關仍 34/36，連戰在 216.62 秒遇旋律彈，Lv.4 用時 47.283 秒。未採用 | 還原首輪物理，留下預警，續奏才調發射方向 |
| 修正二 | a0a9d3e，v3/、test-results/fair-v3 | 首輪 4 份 CSV 相同，續奏中心 0/1632 受阻，A、B 各 8/8，B 中央無傷擊破。第一關 22/22、第二關 38/38。保留此版 | 僅核對效能複測及重播交付，等待真人 |

以上相對證據路徑以 test-results/fair/ 為根。每個 v 目錄有 sync.html、probes.json、routes.json、各個成功的按鍵串和軌跡。初版與修正一另有 patch、gates.js、sync.log 及 waves/。原版正確探針是 base/probes.json，before/probes.json 是已排除的舊探針。修正二使用 regression.log、full/，不使用第一次逾時的 waves/ 或尚未核對原版再爆顆數的 sync.log。各原始建置 SHA-256 前 12 碼依序為 2754cfd67361、ce69ef2597ac、5d6ec686e8ca 和 465a1c67e218。未採用分支以當輪保存的原始碼差異、測試程式及原始 HTML 還原，未合入 main。

## 已結案，等待真人試玩

保留 a0a9d3e 的遊戲，未使用額外修正。已核對 17 份重播、13 組實拍、兩關瀏覽器回歸、三次 X 正式試演與謝幕、壓縮檔及兩份 HTML 內容。證據包含 v3/verify.log、coda.log、smoke.log、review-repeat.log、pair.log 與 test-results/fair-repeat/review.json。v3/ 下的 art 取景有八張圖。最後一次獨立三次 X 試演用時 35.17 秒。效能風險與未執行項目見[完整報告](README.md)。下一步僅等待真人回饋，無進行中的工作。

[前後實拍](compare.png) ｜ [按鍵重播](route.png) ｜ [逐段 FPS 與音訊取樣](timing.csv)

# 迷霧竹林・道中樂器編隊

## 可續接紀錄

- 基準 `backup/pre-ensemble-e7ca533`（本機 main 的 e7ca533）。第一關 SHA-256 為 `c0d8825d4b2082dfda9163184a711c55f2fb1df6c4ece8fa51cc591c86ac6c4d`，第二關 `465a1c67e2183eb72489e14bf966b1d9b9108e95ddf41cf2bbd501b9f175d814`。兩套回歸與重建無差異。原版 40 隻燈籠與兩個固定發射點分離，先擊破無法阻止發射。全波 288 發，平均 17.12、峰值 37。原 choose 路線剩 2 命、3 X、50 Power。中心站樁 Shift，14 / 21.7 / 39.4 秒施放 X，瀏覽器交接 3 命、0 X、50 Power。首輪兩套瀏覽器測試短暫重疊，有長幀，獨立複測以 control 為準。
- 本地原檔位於 `test-results/ensemble/{base,control}`，兩關回歸為 `test-results/ensemble-{base,control}`。基準測試工具見本節初次提交。下一步只替換道中發射源與樂器表演，檢查實拍、可受傷路線與交接。一次實作，尚有兩次修正。

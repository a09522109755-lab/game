# 月影千花

## 多關卡整合的長期架構方向

[連戰入口](campaign/main.js) 注入竹林控制器與結算方法，與神社獨立版使用相同的 [Phaser 場景](src/app.js)。同一頁、同一畫布及 AudioContext 走完全程。獨立的第二關仍使用自己的選段與除錯介面。

### 第二關道中的開發邊界

| 責任 | 新增或調整功能時的做法 |
| --- | --- |
| 共用戰鬥 | 優先沿用 [角色定義與屬性](src/character.js)、[Battle](src/battle.js) 的移動、物件池、碰撞距離、技能生命週期及資源欄位。由 [SyncBattle](sync/battle.js) 擴充音樂戰規則，避免為新敵人複製戰鬥迴圈或將竹林拍點寫入共用核心。 |
| 關卡與敵人 | 關卡配置負責段落、波次、編隊和出場條件。敵人資料負責耐久、移動路徑及攻擊行為。兩者留在關卡模組內，以敵人類型或攻擊識別碼連接。共用角色不依賴特定敵人或歌曲。 |
| 音樂時間軸 | 保留 [樂句標記](sync/score.js)、[時間軸與事件派送](sync/timeline.js) 和 [攻擊實作](sync/patterns.js) 的分工。譜面決定何時觸發事件，關卡決定派出哪種敵人，敵人行為不自行啟動另一個音樂時鐘。 |
| 獨立入口 | 保留 `npm run build` 與 `npm run build:sync`，分別產出 `dist/index.html` 與 `dist/sync.html`。各關可從預設初值獨立啟動，測試與練習不依賴前關存檔或通關流程。 |

### 神社到竹林的交接

1. 神社完成勝利演出與結束事件後，[clearShrine](campaign/run.js) 建立只含純量的凍結快照，沿用 `settle` 入帳一次並解鎖第二關。保留角色 ID、Power、剩餘生命、X、分數、擦彈。擊破與金幣只作報表用。普通失敗仍走神社結算。
2. `crossing` 繪製交接摘要，約 5.2 秒自動出發，手動確認至少留 450 毫秒讓舊曲淡出。等待素材就緒，Esc 或失焦凍結倒數。回標題會使舊的載入請求失效。準備失敗可重載，無須重結算。
3. [enterGrove](campaign/run.js) 依角色 ID 從竹林角色定義建立新局，使用同一技能等級。provisions 從同一快照套用 relay 保底，生命與 X 取原值與下限的較大值。重試不疊加。技能替換成千櫻結界。等級由 Power 重算，傷害餘額從零起算。新建玩家位置、浮游砲、物件池、敵人與事件游標。不同於竹林內部的 [arrival.carry](sync/arrival.js)，不帶入第一關的技能函式、保護幀或上一關暫態。
4. [Grove](campaign/grove.js) 使用 [共用解碼與播放](sync/playback.js) 以及既有 Transport。道中結束的 `over` 同時有 `arrival`，不可當作最終勝利。Boss 放完尾聲才結算。暫停會停音訊及模擬。重試銷毀舊播放來源、輸出與技能，以原快照重開竹林。離開後僅保留可重用的解碼快取。
5. 第二關失敗或兩關通關時入帳本輪可領取的竹林金幣，並寫連戰最高分 `campaignBest`，通關另增 `campaignClears`。不重計神社及同一交接點已支付的樂手獎勵。共用 `tsukikage.v1`，無舊欄位時向下相容。校正初值可取同源竹林偏好，連戰另存 `campaignOffset`。關卡快照不寫入存檔。

### 目前邊界

只有花守澪有兩關技能配對。未來新增角色須補對應定義，不可直接序列化角色函式。譜面、編隊與關卡內接力均由關卡管理。若日後增加永久獎勵、跨頁續玩或劇情掛起，需另定交易與存檔規則。驗證與數據見[連戰報告](docs/campaign/README.md)。

## 第一關與共用模組現況

第二階段的試玩流程由標題、黃昏神社、狐嫁與真身四式與結算組成。所有座標以 560 × 800 戰場為準，固定每秒 60 次邏輯更新，Phaser 3 管理遊戲循環與 Canvas。畫面、聲音與儲存不參與模擬，測試可以直接驅動戰鬥。

- character.js 管理角色名冊、解鎖條件、選角驗證與開局屬性。各角色的數值與行為放在 characters/，目前只有花守澪。
- power.js 管理掉落物、吸收及按角色曲線升級。浮游砲由花守澪的 prepare 與 fire 控制。Power 和浮游砲由每局 Battle 持有，不寫入永久存檔。
- shrine.js 安排敵機進場、軌跡、生命和階段。patterns.js 的招式只依賴發射器、瞄準角和時間。後續關卡各自提供同樣的更新介面、背景與曲目 ID。
- battle.js 統一處理輸入、物件池、相對運動碰撞、擦彈、炸彈、擊破與結算事件。
- render.js 只讀取戰鬥狀態，使用預先繪製的彈圖及分層背景。介面採 DOM，鍵盤和滑鼠共用動作。
- audio.js 負責效果音和兩路音量，music.js 以 Web Audio 解碼、快取、交叉淡化和循環曲檔。切換場景時以請求序號使過期的解碼結果失效。
- save.js 沿用版本化存檔。purchase 以 progression.js 的清單檢查等級、價格及餘額，寫入失敗回復扣款與等級。
- balance.js 集中定義升級門檻、掉落機率、點數與生命值。power.js 只在擊破時透過 Battle.random 抽取一次。可傳入固定亂數產生器重現掉落，敵人編隊和射擊時序不受亂數影響。
- cutins.js 繪製招式立繪和勝利演出。shrine.js 的 intro 設定立繪時間，期間不產生 Boss 攻擊且雙方不會互相造成傷害。

## 角色擴充

目前使用 `roster` 內唯一的起始角色花守澪。標題、試玩流程和操作完全沿用原版。戰鬥模擬可以在 Node.js 中執行，圖片和 Canvas 繪製留在瀏覽器端。

1. 在 `src/characters/` 定義新角色，參考 `mio.js`，並於 `src/character.js` 的 `roster` 註冊。使用唯一且固定的字串 `id`，顯示名稱可以修改。設定 `starter:true` 代表初始可用。名冊須至少保留一位起始角色。
2. 在 `src/balance.js` 的 `powerCurves` 新增從 0 開始且嚴格遞增的累計門檻，角色以 `thresholds` 引用。側欄刻度、上限及拾取邏輯依本局角色重建。`modes` 提供一般和低速的射擊名稱，`powerHint` 提供操作說明。
3. 在 `src/characters/views.js` 登記角色 `assets` 對應的繪製工廠，可共用既有素材。以靜態 import 載入圖片，建置時會嵌入單檔版。繪製順序為 `projectiles`、敵人、道具、`body`、粒子、`effects`、敵彈與判定點。角色檔案可提供各自的精靈、攻擊圖案與技能特效。
4. 角色的 `story[stage.id]` 存放各事件的劇情資料鍵。`stageEnd` 可分別指定 `win` 和 `loss`。沒有註冊對話介面時遊戲直接繼續。

### 戰鬥資料與行為

| 欄位 | 用途 |
| --- | --- |
| fast、slow、radius、graze | 每幀移速、低速、判定半徑與擦彈距離 |
| lives、bombs、hitInvincibility、magnet | 初始生命、必殺技次數、受擊無敵幀與吸收距離 |
| damage、shotRadius、shotInterval、shotCapacity | 單發傷害、子彈半徑、正整數射擊間隔與子彈池容量 |
| grazePoints | 擦彈得分。金幣依敵人分類，不受角色屬性影響 |
| prepare(g)、fire(g) | 拾取道具後更新角色專屬物件，冷卻歸零時發射 |
| skill、ultimate | 可選特殊技能與 X 鍵必殺技 |

每局可變資料放在 Battle 實例。角色定義、行為函式及劇情表是共用設定，不能把計時器或浮游砲位置寫回定義。技能的 `activate(g)` 回傳當次施放狀態，回傳空值代表未發動。可選的 `affect(g, enemy, cast)` 在每名敵人移動後執行，`tick(g, cast)` 每幀執行一次，回傳真值保留狀態。特殊技能可透過 `g.skill()` 或輸入 `skill` 觸發。花守澪未配置額外技能，沒有新增按鍵。`g.bomb()` 保留原本 X 鍵操作，成功發動才消耗一次。

### 解鎖與共通成長

沿用 `tsukikage.v1`。新增的 `selectedCharacter`、`unlockedCharacters` 和 `defeatedBosses` 與原本的數字關卡進度 `unlocked` 分開。舊存檔若有通關紀錄且缺少 Boss 欄位，會補記唯一既有 Boss 夕霧。載入只在記憶體補齊欄位，下一次設定或結算時一併寫入。

- 設定 `unlock: {boss: 'yugiri'}` 可依過往及新通關紀錄解鎖。特殊條件可設定 `unlock: {when: (profile, run) => run.won && run.graze >= 100}`。同時指定時任一成立即解鎖。若兩項必須同時達成，在 when 內合併判斷即可。條件只在結算時檢查，已解鎖的角色不會因下一局失敗而消失。
- 大廳呼叫 `selectCharacter(save, id)` 驗證名冊和持有狀態，回傳 true 後呼叫 `write()` 儲存。未知或未解鎖的選角會退回起始角色。`main.js` 開局時已使用 `selectedHero(save)`。
- 金幣和四項永久等級由全角色共用。只有 progression.js 內的 lives、bombs、guard、magnet 會被套用。其他舊欄位原樣保留，不參與讀值。prepareHero 在新局複製屬性，跨關由原生命與 X 套保底，不再疊加起始加成。受傷保護和吸附距離沿用升級值。

### 擊殺與入帳

Battle.hurt 及 SyncBattle.hurt 在首次致死時呼叫 credit。Boss、碰撞消失、自然離場及霧散皆不走小怪獎勵。神社的 settle 保護關卡來源與重複結算。竹林只在兩關連戰結算，獨立測試不讀寫錢包。campaign/run.js 以不可變的交接快照作為 WeakMap 的鍵，每個交接點有一組已領取起音。每次重試另建待領清單，保留前次已領取的集合。當前譜面保證每次起音只對應一名樂手，若未來同一時間出現多體，需改用獨立編隊成員 ID。

道中過場只傳遞本局帳本。finishCampaign 在失敗或完整尾聲後才入帳，對局及帳本各自標記已支付。重試、暫停及重新整理不重播結算。尚未入帳的擊殺在中途棄局或重新整理時作廢。未設伺服器或跨分頁交易，請勿同時開啟多個寫入相同存檔的分頁。

### 衝鋒

各關負責指定敵人與起手條件。src/rush.js 在 60 Hz 的移動步驟鎖定方向、維持預警、直線離場並繪製指引。沿用既有接觸半徑，繪製位於敵彈底層。竹林還需已演奏、非休止、非霧散，沒有另建音樂時鐘。

## 劇情接口

建立 Battle 時以第四個參數傳入 hooks。每個處理函式接收當局實例、resume 及角色對應的劇情鍵。原本只使用前兩個參數的處理方式仍然有效。未註冊的事件直接略過。註冊後在呼叫 resume 前不更新戰鬥、射擊、炸彈與計時器。處理函式需要自行關閉劇情介面並呼叫 resume，重複呼叫不會推進另一個事件。此版沒有註冊劇情畫面。

| 事件 | 時機 |
| --- | --- |
| beforeStage | 首次更新之前 |
| beforeBoss | 清掉雜兵與敵彈後、建立 Boss 前 |
| afterBoss | 最後一式擊破後、勝利演出前 |
| stageEnd | 勝利或死亡演出後、交付結算前 |

```js
function showStory(battle, resume, scene) {
  if (!scene) return resume()
  dialogue.show(scene, resume)
}
const hooks = {
  beforeStage: showStory,
  beforeBoss: showStory,
  afterBoss: showStory,
  stageEnd: showStory
}
const run = new Battle(onBattleEvent, shrine, selectedHero(save), {hooks, skills: save.skills})
```

上例的 dialogue 是未來由介面層提供的物件。切換畫面時，介面層也應清掉已按住的方向鍵並接管交談期間的輸入。


## 第一關的兩種形態

- shrine.js 管理四段生命值與換式，前三式只有狐嫁的名稱、肖像與精靈。bossId 保持 yugiri，舊版角色解鎖和通關紀錄可沿用。
- 第三式結束時 ritual.js 複製殘彈的位置和顏色供繪製，清空碰撞池。Battle.step 在 390 幀內只推進解放演出和模擬時鐘。移動、敵我射擊、傷害、道具和技能計時全部凍結，Esc 仍可暫停。
- ceremony.js 負責面具、狐火、月光與九尾剪影。第 300 幀觸發 climax，顯示終式名稱。第 373 幀換成最終精靈，最後 17 幀淡入戰場。第 390 幀解除鎖定。
- 音樂沿用原 Boss 主題材料，前三式為 108、128、152 BPM，終式為 180 BPM。music.js 預解碼下一首曲子，第三式同時預解碼鈴聲與終式。解放期間暫停會同步凍結當前音軌的播放位置。更動 downbeat 時應同步調整 music/wedding.py 的單次音軌。

## 第二關 3.3E+2 音樂戰

第二關保留獨立建置、共用 Battle 與角色程式。第一關的 src、素材、關卡入口和存檔未更動。

### 從音樂到攻擊

1. sync/clock.js 沿用 Web Audio 的輸出時間估計。main.js 讀取編排後的播放秒數，battle.js 加入校正值，按固定 60 Hz 模擬追上音訊進度。
2. sync/score.js 指定兩首 MP3 的攻擊標記、Drop 和休止。accents.json 仍是候選清單，只直接供高頻光點取樣。sync/timeline.js 保留分段拍點錨點與 Cursor。先保留 Drop，依間距排入主要攻擊，再放入次要回應。同時點依轉場、主攻、次攻、視覺的順序派送。
3. sync/patterns.js 將樂器層轉成攻擊或光影。正常模式下 BPM 不額外發射敵彈，弱拍可為既有曲線彈排定轉向。sync/resonance.js 繪製弦線、震波、扇形與蓄力預警。sync/difficulty.js 集中保存各段 HP、彈量、速度、間距、獎勵與火力參數。
4. sync/trace.js 記錄最近事件、實際音源讀值、同屏峰值和最近 60 個模擬步的發射總數。補幀時同一顯示幀內派送的事件會共用當次聲音讀值，預定時間各自保留。sync/monitor.js 只負責介面。跳段重建的敵彈列入當前數量，不回填歷史分數與輸出統計。

### 破防與重奏

前六段歸零後等待下一個 section 事件，3.3E+2 在短暫喘息後轉入返奏，3.3E+1 保留 11 顆鼓環及三對旋律彈，3.3E 與 3.4 保留較小的鼓環與兩對旋律彈，3.2 預設只保留弱鼓環。第七段只初始化一次 HP。爆發、激戰與決勝為同一段內的 act 事件，共用傷害進度。未擊破時 AudioBufferSourceNode 在樣本層循環決勝段，無須等待下一個畫面再啟動音源。開發者生存比較仍可在第一輪末端存活過關。

### 終式時鐘與尾聲

1. `sync/finale-score.js` 以素材秒數描述每個起音、樂句、休止與通道。`atSource` 映射為遊戲時間。`timeline.js` 只納入原曲 182.150 秒前的攻擊，後續以獨立譜面取代。Cursor 照舊按事件優先權派送，BPM 來自分段錨點。
2. `sync/finale-audio.js` 在各聲道的暫存緩衝區組合引子和終曲。進入點與循環點均在重拍前 55 ms 內以餘弦曲線混入下一段的前導取樣。未改寫原始檔。解碼後共用同一音樂緩衝區與尾聲緩衝區。
3. `Transport.position` 維持單調遞增的實際輸出秒數。恢復播放只對音源偏移取餘數，模擬照校正後時間追幀。越過循環邊界時，戰鬥用 epoch 扣除已重複的長度，重建決勝段 Cursor，保留玩家、殘彈、技能、得分及 HP。除錯派送時間使用單調時鐘，主時間條顯示樂句位置和循環次數。
4. `SyncBattle.release()` 封鎖攻擊與輸入傷害，清除技能，留下敵彈座標給 `finale-view.js` 繪製無判定光粒。`Transport.closePhrase` 在預留 90 ms 後的下一拍排入尾聲，兩音源交疊 45 ms。暫停同時斷開兩聲部，恢復時按偏移還原漸變或只播剩餘尾聲。`complete()` 到達尾聲結束時間才結算一次。決勝未擊破時沒有計時勝利。
5. `boss-art.js` 內嵌四張透明 PNG。一般姿態與重拍共用原圖，旋律換撥弦，Drop 使用揚撥圖，終式交替兩張全力演奏圖。擊破後才放大落敗圖並淡出琴弦。T 面板臨時選圖時以單張圖取代全組，避免誤混兩個角色。

### 道中、登場與 Boss

- 只有 stage 譜面呼叫 [grove-score.js](sync/grove-score.js)。它將既有攻擊和警告綁到同一個演奏位置，加入選定的鈴音與入場事件。共享譜面不持有本局生命或擊破狀態。每局的 [instruments.js](sync/instruments.js) 依事件找到仍存活的演奏者，移動、接觸、射擊與傷害仍走共用戰鬥流程。BPM 測試層除外。
- [instrument-assets.js](sync/instrument-assets.js) 在瀏覽器端註冊四張透明圖。[instrument-art.js](sync/instrument-art.js) 負責解碼和分格。[instrument-view.js](sync/instrument-view.js) 以原譜面時刻繪製動作與預警，缺圖才使用備用圖。[交件規格](docs/ensemble/ART.md) 與敵人半徑獨立。

- `sync/main.js` 只使用一個 Transport。道中曲解碼後預載 Boss 曲。道中播放至尾端才呼叫 `SyncBattle.complete()`，結束該場模擬並建立 `arrival`。此時尚未結算剩餘資源。殘彈轉為只讀的光點座標，停止射擊、碰撞、敵人更新與 X 消耗。
- `sync/arrival-sound.js` 產生 6.4 秒立體聲撥弦緩衝，使用音效音量。登場與 `sync/arrival-view.js` 都以這段音源的位置計時。暫停保留位置，略過與自然結束共用 `leaveArrival`，先停止舊音源再由零秒播放 Boss 曲。保留播放時鐘與譜面原點，過場時長不加入 Boss 拍點。
- `sync/arrival.js` 的 `entrance.name` 留空，只顯示類型。未來可傳入 `hooks.beforeBoss(run, next, scene)`，沿用 Battle.cue 暫留最後一幀，呼叫 next 才接曲。leaving 與啟動序號防止二次接曲或舊的解碼結果復活。
- 交接快照包含兩關連戰標記 campaign、角色定義、位置、集中狀態、浮游砲位置、生命、必殺次數、Power、未滿 24 點的傷害、分數、擊破與擦彈。等級按角色曲線重新計算。進場保護 60 幀，清除持續技能、殘彈及舊受擊計時。連戰進入 Boss 後按重新挑戰會重用交接快照。單獨練習與跳段使用面板初值。
- `sync/boss-art.js` 將待機圖與四格演奏圖集分別註冊到 130 × 130 畫布，讀取每格琴橋、指板遮擋及撥子位置。drawPose 僅繪製登場、終式切入和謝幕大圖，本機預覽也只替換大圖。
- `sync/boss-motion.js` 的 motion 從 g.clock、撥弦、重鼓、低頻、Drop、破防時間戳及擊破後的 outro.elapsed 取樣，暫停或跳段沿用現有音訊時鐘。戰鬥沿用中心座標與半徑 38 的射擊命中圈，人物接觸判定沿用 Battle。檔案預覽解碼完成後立即釋放 Object URL。

### 道中掉落與收束

竹林編隊和演奏時刻留在 `sync/grove-score.js`，移動由 `sync/instruments.js` 控制。只有竹林道中建立 harvest。SyncBattle.hurt 以實際扣血計入傷害餘額，發 P 後扣除已兌換部分。共用道具池、`src/power.js` 及 `src/power-view.js` 負責吸附、拾取與顯示。Boss 接收餘額，保持原有直接成長。relay 參數在 `sync/difficulty.js`，只有跨關標記能觸發破防補命。

道中 resolve 事件先把敵人與彈心移交 mist 視覺層，再跑碰撞。道具開始追蹤，玩家可以移動，停止追加射擊。淡出不走擊殺、傷害或結算函式。原音軌播完才進紅傘過場。

### 角色必殺技

`sync/ultimate.js` 以 syncMio 延伸花守澪，保留第一關原定義。共用 Battle.activate 負責鎖定、消耗、技能事件，Battle.tickEffect 每個模擬步呼叫角色的 tick。啟動只清彈一次。短暫防護由 guard 檢查，不覆蓋玩家的受擊無敵。結界在碰撞前從敵彈池攔截，轉存至本次施放的花瓣池。花瓣選擇最近存活目標，命中沿用 SyncBattle.hurt、破防及 Power 累計。

兩關共用 `src/skill-banner.js` 的立繪與斜切動畫，由 `src/render.js` 和 `sync/ultimate-view.js` 分別呼叫，避開自機所在的半場，敵彈最後繪製。音效由角色的 sound 陣列定義。技能自然結束或死亡、離場、再挑戰、換段練習、交接及最終擊破時執行 end，清掉未命中的花瓣。暫停不推進模擬。一般音樂分段切換不取消結界。

### 難度與譜面

`sync/difficulty.js` 以 duet（3.3E+2）作為 defaultPreset。它繼承 encore（3.3E+1）與 tuned（3.3E）的樂句和通道列間隔，另保留 original、standard、hard 供比較。主攻起音、休止和分段血量共用，`sync/timeline.js` 為各自的終式彈列預建獨立事件表。每局以自身 Cursor 讀取，切換預設不修改正在播放的譜面。詳見 [平衡紀錄](BALANCE.md)。

正式入口共用第七段 2,660 HP。T 面板透過 practice() 傳入 shortFinale，只有本次跳段與重試使用。SyncBattle.enter 在第七段進場才覆寫該局的血量與上限，數值來自 practiceLimits.shortHP（380）。不修改共用的歌曲資料、分段時刻或本機存檔。


3.3E+1 和 3.3E+2 的 resources 設定包含開場生命、必殺和補充間隔。T 面板選擇難度時同步填入初值，允許手動覆寫。連戰時優先取交接快照。SyncBattle.earnedUltimate 由累計擊破數及所選難度計算，實際獎勵與 HUD 提示共用同一判斷，漏破不計次。

### 3.3E+2 雙層演奏

- `sync/accents.js` 由戰鬥秒數標記強拍，overlay 只在 duet 的 Boss 譜面加入 riff、wind、echo，與原本事件共享 Cursor、延遲校正、跳段預演及決勝循環。終式回圈末補下一次舉撥，休止只允許無傷預告。時鐘與兩首 MP3 不變。
- `sync/strings.js` 負責連奏、強拍圖形及再爆。`sync/patterns.js` 保留原本聲部的起音。前六段破防時先停發，後續以交替側弦取代主旋與強拍加層，原有子彈自然離場。第七段直接交給 release 清彈與排定尾聲。所有傷害彈經 SyncBattle.fire 進既有 2,048 格物件池。F2 每秒統計包含連奏，最近音樂事件避免被連奏覆蓋。
- `hooks.voice?.({at,tier,shape,part,act})` 在選定的強拍及極拍派送一次。at 已含循環偏移，part 與 act 從零起算。跳段預演不送出語音。未提供正式音檔，預設無聲。
- `sync/boss-motion.js` 只讀取音訊模擬步和既有事件。五個手繪姿態分開註冊，袖口和下襬分區產生 16 格循環。頭、手指與琴橋保持在原畫座標。極拍只位移背景最多兩像素。玩家在 y 大於 290 處時，近 Boss 的敵彈先畫，再疊上人物。玩家上移時敵彈一律在人物上方。完整數據見[對照紀錄](docs/3.3E-plus2/README.md)。

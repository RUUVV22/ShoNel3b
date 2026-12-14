from pathlib import Path
from xml.sax.saxutils import escape
import json, re, math
from io import BytesIO
from reportlab.lib.utils import ImageReader
from PIL import Image as PILImage
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
import fitz

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'output/pdf/Sho_Nel3b_Unity_Handoff_Scorpion_Night_Codenames.pdf'
OUT.parent.mkdir(parents=True,exist_ok=True)
TMP=ROOT/'tmp/pdfs'; TMP.mkdir(parents=True,exist_ok=True)
pdfmetrics.registerFont(TTFont('Arial','C:/Windows/Fonts/arial.ttf'))
pdfmetrics.registerFont(TTFont('ArialBold','C:/Windows/Fonts/arialbd.ttf'))
PLUM=HexColor('#351326'); CORAL=HexColor('#E75A3C'); GOLD=HexColor('#F2B529'); CREAM=HexColor('#FFF0CF')
W,H=595.28,841.89
c=canvas.Canvas(str(OUT),pagesize=(W,H),pageCompression=1)
c.setTitle('Sho Nel3b | Unity migration handoff | Scorpion Night and Codenames')
c.setAuthor('Sho Nel3b project documentation')
body=ParagraphStyle('body',fontName='Arial',fontSize=10.2,leading=14.8,textColor=PLUM,spaceAfter=8)
small=ParagraphStyle('small',parent=body,fontSize=8.2,leading=11)
tbl=ParagraphStyle('table',parent=body,fontSize=8.7,leading=12)
page=0; y=0; toc=[]

def para(t,style=body,width=491,x=52):
 global y
 p=Paragraph(t,style); aw,ah=p.wrap(width,700)
 if y-ah<55: raise ValueError(f'Page {page} overflow at {t[:70]} ({y-ah})')
 p.drawOn(c,x,y-ah); y-=ah+8
def h(t):
 global y
 y-=6
 para(t,ParagraphStyle('h',parent=body,fontName='ArialBold',fontSize=13.5,leading=17))
def note(t):
 para('<b>'+t+'</b>',small)
def table(headers,rows,widths):
 global y
 headerstyle=ParagraphStyle('th',parent=tbl,textColor=CREAM,fontName='ArialBold')
 data=[[Paragraph(escape(str(v)),headerstyle) for v in headers]]+[[Paragraph(escape(str(v)),tbl) for v in row] for row in rows]
 t=Table(data,colWidths=widths,hAlign='LEFT')
 t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),PLUM),('TEXTCOLOR',(0,0),(-1,0),CREAM),('ROWBACKGROUNDS',(0,1),(-1,-1),[HexColor('#FFF9ED'),HexColor('#F8E7CA')]),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8),('LINEBELOW',(0,0),(-1,0),2,GOLD)]))
 _,ht=t.wrap(491,700)
 if y-ht<55: raise ValueError(f'Table overflow page {page}: {y-ht}')
 t.drawOn(c,52,y-ht);y-=ht+12
def img(path,x,top,w,h):
 im=PILImage.open(ROOT/path); iw,ih=im.size; scale=min(w/iw,h/ih)
 im=im.convert('RGB'); im.thumbnail((int(w*3),int(h*3)),PILImage.Resampling.LANCZOS)
 data=BytesIO();im.save(data,format='JPEG',quality=93,optimize=True);data.seek(0)
 c.drawImage(ImageReader(data),x+(w-iw*scale)/2,top-ih*scale,width=iw*scale,height=ih*scale)
def begin(title,kicker='IMPLEMENTED SYSTEM / UNITY HANDOFF',sources=None):
 global page,y
 if page: c.showPage()
 page+=1; toc.append((page,title)); y=H-65
 c.bookmarkPage('page'+str(page));c.addOutlineEntry(title,'page'+str(page),level=0)
 c.setFillColor(CREAM);c.rect(0,0,W,H,fill=1,stroke=0)
 c.setFillColor(PLUM);c.rect(0,H-22,W,22,fill=1,stroke=0)
 c.setFillColor(CREAM);c.setFont('ArialBold',8);c.drawString(52,H-15,'SHO NEL3B  /  SCORPION NIGHT + CODENAMES')
 c.setFillColor(CORAL);c.setFont('ArialBold',8.3);c.drawString(52,y,kicker);y-=28
 para(title,ParagraphStyle('title',parent=body,fontName='ArialBold',fontSize=25,leading=29))
 c.setStrokeColor(GOLD);c.line(52,44,W-52,44)
 c.setFillColor(PLUM);c.setFont('Arial',8);c.drawString(52,30,'31 October 2026  |  Repository snapshot 3708df9');c.drawRightString(W-52,30,str(page))
 if sources:
  para('Evidence: '+escape(sources),small)
def flow(labels):
 global y
 for i,(title,sub) in enumerate(labels):
  c.setFillColor(PLUM);c.roundRect(70,y-49,455,47,7,fill=1,stroke=0)
  c.setFillColor(GOLD);c.setFont('ArialBold',10.3);c.drawString(84,y-19,title)
  c.setFillColor(CREAM);c.setFont('Arial',8.6);c.drawString(84,y-35,sub)
  y-=62
  if i<len(labels)-1:
   c.setStrokeColor(CORAL);c.line(297,y+12,297,y+3)
   c.line(293,y+7,297,y+3);c.line(301,y+7,297,y+3)
 y-=5

begin('Two games. One shared system.','ILLUSTRATED TECHNICAL DOCUMENTATION')
para('A source-based guide to the existing games and their multiplayer platform, followed by a practical Unity migration design.')
img('assets/game-logos/werewolf_logo.png',52,y,238,163)
img('assets/game-logos/fak_alshifra_logo.png',305,y,238,163);y-=180
h('Scorpion Night + Codenames')
para('Scope: shared rooms, lobby, player identity, networking, secret information, game rules, timers, audio, visual assets, Unity structure, deployment and validation. Only these two games belong in the proposed Unity product.')
para('<b>What this document is:</b> an implementation inventory and developer handoff based on the files present in this checkout. It does not claim authorship of earlier work or reconstruct missing development history.')
para('<b>What is being delivered:</b> documentation, existing artwork examples and explanatory diagrams. The Unity application has not been created or converted by this task.')
note('Reading convention: IMPLEMENTED describes source behavior. PROPOSED describes work to perform in Unity or the backend. Diagrams explain systems; they are not screenshots of a finished Unity build.')

begin('Reading map & scope')
table(['Pages','Topic'],[
('3-5','Architecture, reusable systems and room lifecycle'),('6-10','Transport, event reference, state/privacy and reconnect'),('11-12','Codenames rules and Unity presentation'),('13-19','Scorpion setup, phases, role catalog, abilities, swaps and results'),('20-21','Narration, sound and approved art inventory'),('22-24','Unity scenes, services, DTOs and UI behavior'),('25-27','Migration sequence, deployment and acceptance tests'),('28-29','Source map, official references and asset manifest')],[60,431])
h('How to use this handoff')
para('Read pages 3-10 before implementing either game. Build the shared room and state layer once. Then implement Codenames as the simpler end-to-end vertical slice, followed by the timed and private-action Scorpion Night flow.')
para('The proposed first migration keeps the existing Node.js game server and replaces the Expo client with Unity. This preserves tested rule behavior and allows old and new clients to be compared against the same server.')
para('A later C# server rewrite is possible, but must preserve the rule contracts, per-player serialization and test scenarios documented here. A Unity client does not require moving the game authority onto a player device.')
note('Names matter: Scorpion Night uses the internal game ID WEREWOLF and the files werewolf.js / WerewolfScreen.js. Codenames uses CODENAMES; its current server display title is Decode the Clue. Keep stable IDs while choosing final display names.')

begin('Architecture that already exists',sources='server/src/createServer.js; game/RoomManager.js; realtime/socketHandlers.js; mobile/context/GameContext.js')
flow([('Player device: current Expo client / proposed Unity client','Input drafts, screen navigation, images, audio, animations and preferences'),('Socket.IO event + acknowledgement','The socket identifies the player; commands request a legal action'),('RoomManager: shared authority','Room membership, host permission, selected game, status, timers and versions'),('Selected game module','Validate action -> change authoritative session -> resolve outcome'),('Per-viewer serialization -> state:update','Each connected player gets a personalized snapshot, never the raw session')])
para('The server stores rooms in an in-memory Map. socketIndex maps a socket to its room and player. Scorpion timers also live in this process. The client holds a session credential and a rendered snapshot; it is not the rule authority.')
para('The host is an administrative player inside the room, not the machine running the game server. A host change transfers permission; it does not move server state between devices.')
note('PROPOSED: retain this boundary in Unity. Client animations may anticipate a visual transition, but a card reveal, swap, vote or winner is confirmed by server state.')

begin('Shared systems to reuse',sources='RoomManager.js; GameContext.js; services/socket.js; utils/deepLinks.js; hooks/useRoundInputs.js')
table(['System','Current behavior','Unity responsibility'],[
('Room + lobby','Create/join, host control, connected players, game selection','RoomService + LobbyPresenter'),('Identity','UUID player ID; random 24-byte token encoded as hex','Persist credentials; reconnect with token'),('Rules','Game modules validate commands and serialize views','Render server results; send legal requests'),('State updates','Full personalized snapshots with stateVersion and serverTime','Snapshot store; discard older versions (proposed)'),('Round lifecycle','Separate round counter per game; replay and return to same room','Clear local drafts at round/phase boundaries'),('Invites','Five-character code, QR, HTTPS query and custom links','Platform link handler, clipboard and QR UI'),('Feedback','Action acknowledgements, Arabic errors, busy state, connection pill','Notice banner and pending-command UX'),('Preferences','Saved name, endpoint, mute and session','Settings storage; platform-appropriate token storage')],[86,210,195])
para('The shared shell owns connection, session and lobby navigation. Each game owns its own view. Local input drafts should survive unrelated state updates, while changing room, game, round or phase clears selections that no longer apply.')
note('Two-game scope is a future change: filter the catalogue AND enforce a backend allowlist for CODENAMES and WEREWOLF. Merely hiding other games in Unity would still leave their server commands available.')

begin('Room lifecycle & host permissions',sources='server/src/game/RoomManager.js; mobile/utils/deepLinks.js')
flow([('Create or join a room','LOBBY -> select game -> configure players -> host starts'),('Play a round','ACTIVE -> selected module owns the session'),('Finish or explicitly leave the Scorpion round','FINISHED -> host replays, or host returns group to LOBBY')])
para('Room codes are five characters. Generation uses ABCDEFGHJKLMNPQRSTUVWXYZ23456789, avoiding ambiguous letters. Validation accepts five A-Z/2-9 characters; a syntactically valid but absent code still fails. Names are trimmed, internal spaces collapsed, and limited to 2-20 characters. Duplicate names compare using Arabic normalization.')
para('The room lobby accepts up to 20 players. Codenames starts with 4-20 connected players and both team roles present. Scorpion Night starts with 4-16 players, with every room member connected. Joining after start is rejected.')
para('Only the host selects a game, starts/restarts, edits another player\'s team/role or removes a player. Players may choose their own team in the lobby. Removing players is lobby-only. The host cannot remove themselves through the remove-player command.')
para('Codenames returns to the lobby after a finished game. Scorpion Night also permits host return during setup or an active round; its current UI uses confirmation. The room and connected group remain together.')
note('Invites: shonel3b://join/A7K92, legacy codenames://join/A7K92, an HTTPS ?room=A7K92 URL, or /join/A7K92. A room code is an invite locator, not a private session token.')

begin('Multiplayer transport & reliability',sources='mobile/services/socket.js; GameContext.js; server/src/createServer.js; socketHandlers.js')
para('IMPLEMENTED: Socket.IO 4.x with WebSocket and HTTP polling transports. The current client retries connection indefinitely, starting at 600 ms and increasing to a 4-second maximum delay. Connection and action acknowledgement timeouts are 8 seconds. Server heartbeat settings are 25-second ping interval and 20-second ping timeout.')
para('A successful action receives {ok:true,...result}. A rejected action receives an error acknowledgement and action:error. After a successful room mutation, the server emits a fresh state:update separately to every connected player. Some create/join/reconnect responses also include a full state snapshot.')
h('Unity integration decision - proposed')
para('Use a Socket.IO 4-compatible Unity client behind an IGameTransport interface. Prove event names, acknowledgements, reconnects, JSON nulls and target-platform support before building screens. A plain WebSocket client does not implement Socket.IO framing and cannot replace it directly. See official reference R2 on page 28.')
para('For Unity Web, evaluate a browser JavaScript Socket.IO bridge if the selected C# client lacks Web support. Web builds have browser networking constraints; native socket APIs must not be assumed to work there. See R3 on page 28.')
h('Command retry rule')
para('An acknowledgement timeout is an unknown outcome: the server may have applied the command. Do not blindly resend a clue, swap or vote. Refresh/reconnect and inspect state first. The current protocol has no universal commandId deduplication. Add that only as a deliberate protocol change if automatic retries are needed.')
note('PROPOSED: marshal transport callbacks onto Unity\'s main thread. Keep network callbacks independent of scene objects, and unregister handlers when disposing the transport.')

begin('Socket event reference: shared shell',sources='server/src/realtime/socketHandlers.js')
table(['Client event','Payload','Result / restriction'],[
('room:create','{name}','Returns roomCode, playerId, sessionToken, state'),('room:join','{roomCode,name}','Lobby only; returns the same session fields'),('room:reconnect','{roomCode,sessionToken}','Restores matching player; returns full view'),('room:leave','{}','Removes player, or preserves live Scorpion seat'),('lobby:select-game','{gameId}','Host; CODENAMES / WEREWOLF in target scope'),('lobby:update-player','{playerId,team,role}','Host; lobby only'),('lobby:choose-team','{team}','Self; lobby only'),('lobby:remove-player','{playerId}','Host; target receives room:removed'),('game:start','{}','Host; canStart must pass'),('game:restart','{}','Host; FINISHED only; validates readiness again'),('game:return-lobby','{}','Host; active return also allowed for Scorpion')],[140,160,191])
h('Server events')
para('<b>state:update</b> supplies the complete viewer-specific state. <b>action:error</b> carries a failed-command response. <b>room:removed</b> tells the client to clear its local session and display the removal message.')
note('Commands use the authenticated socket mapping for identity. Do not add a caller-supplied playerId to gameplay commands as an authority shortcut. playerId in lobby:update-player names the target of a host action.')

begin('Socket event reference: both games',sources='socketHandlers.js; games/codenames.js; games/werewolf.js; RoomManager.gameAction')
table(['Event / action','Payload example','Meaning'],[
('game:give-clue','{word:"...",count:2}','Codenames: active spymaster'),('game:select-card','{cardId:"card-4"}','Codenames: active agent; ack includes revealedType, turnEnded'),('game:end-turn','{}','Codenames: active agent, clue already given'),('game:action / toggle-card','{action:"toggle-card",cardKey:"SEER:0"}','Scorpion setup: host toggles one physical selection'),('game:action / confirm-cards','{action:"confirm-cards"}','Host validates N+3 deck and deals'),('game:action / ready','{action:"ready"}','Acknowledge own initial role'),('game:action / role','{action:"role",target:playerId}','Use a role ability; target can instead be center index 0-2'),('game:action / role (two)','{action:"role",target:0,second:2}','Two different center cards; player IDs used for player pair'),('game:action / role (skip)','{action:"role",skip:true}','Robber / Troublemaker optional action'),('game:action / ack','{action:"ack"}','Confirm passive role information'),('game:action / ready-vote','{action:"ready-vote"}','Discussion: opt into early voting'),('game:action / vote','{action:"vote",target:playerId}','One secret vote; cannot vote for self')],[143,189,159])
para('Legacy Scorpion {action:"advance"} is host-only and cannot skip an unexpired phase deadline. Unity should normally follow automatic server progression instead of presenting a skip-night button.')
note('Preserve target types: center targets are JSON integers; player targets are ID strings. Missing second and second:null need deliberate handling because rule validation tests for undefined in some branches.')

begin('State contract & secret information',sources='RoomManager.serializeFor; codenames.serialize; werewolf.serialize')
para('Common snapshot fields: roomId, status, hostId, selectedGameId, availableGames, gameCatalogVersion, players, currentPlayerId, canStart, minPlayers, maxPlayers, stateVersion and serverTime. Lobby maxPlayers is 20 even when Scorpion is selected; its start rule still enforces 16.')
table(['View','Fields that may be sent','Information withheld'],[
('Public players','id, name, team, lobby role, isHost, connected','sessionToken and socketId'),('Codenames agent','Words, revealed cards, clue/history, counters','Unrevealed card type is null'),('Codenames spymaster','All card types, same shared turn state','Other players\' session tokens'),('Scorpion setup','Seats, selected card keys, requiredCards, count','No assignment exists before confirmation'),('Scorpion in play','Own starting role, permitted observations, own action flags, timing/cue','Other private roles, other votes, full card graph'),('Scorpion result','Final assignments/variants, center cards, votes, recap, winner','No ongoing secret-state protection needed for that round')],[105,199,187])
para('Scorpion payloads live under a werewolf property. Codenames game fields are spread directly onto the top-level snapshot. Unity DTOs must preserve this asymmetry or use an explicit adapter.')
para('PROPOSED: apply snapshots monotonically using stateVersion within the same room session. Treat JSON IDs as opaque strings and server times as 64-bit millisecond values. Use a JSON parser that supports dictionaries, optional fields and nulls.')
note('Never send raw server sessions and hide them with a Canvas overlay. Privacy is enforced before transmission. On reconnect, request a fresh personal view rather than recovering secrets from local caches.')

begin('Reconnects, host handoff & limits',sources='RoomManager.disconnect / reconnect / leaveRoom; GameContext.restoreSession')
para('The client saves roomCode, playerId and sessionToken. On reconnect it sends room:reconnect with the room code and token. The server matches the token, replaces the socket mapping, marks the player connected and returns the current personal state.')
para('When a host disconnects, host permission transfers to the first connected player. A reconnecting previous host does not automatically reclaim the role while another connected host exists. If no connected host exists, reconnect can establish one.')
para('The default disconnect grace period is 120 seconds. Ordinary room members are removed after expiry. During an ACTIVE Scorpion round, seats remain frozen even after this grace period; leaving explicitly also preserves the seat as disconnected. Returning to the lobby prunes disconnected Scorpion members.')
para('Scorpion phase deadlines continue on the server. Early-vote readiness and completion of voting use connected seats; missing votes become abstentions. Initial reveal readiness checks all frozen seats until its timeout. Mandatory Drunk swaps are performed automatically on timeout.')
h('Current operational boundaries')
para('Rooms are not durably saved. A Node process restart loses rooms, credentials and in-progress games. Reconnect is not restart recovery. There is no account system, matchmaking, voice chat, cloud save or universal action deduplication in the inspected two-game path.')
para('Codenames has no automatic turn timer/recovery in its module. Losing a required team role can stall an active round. Preserve this as known behavior or explicitly design an agreed recovery change; do not silently invent one in the Unity client.')
note('PROPOSED Unity resume behavior: reconnect, replace the local snapshot, clear stale target selections, rebase the clock and skip obsolete narration. Protect the saved token as a bearer credential; exclude it from QR codes and logs.')

begin('Codenames: implemented rules',sources='games/codenames.js; game/gameEngine.js; game/constants.js')
para('4-20 connected players. Each team must have at least one SPYMASTER and one AGENT. Lobby host assignment demotes another spymaster on the same team when necessary. The first room creator starts as the red spymaster; joining players fill missing team roles, then balance team sizes.')
para('The server shuffles the Arabic word list and selects 25 words. It randomly chooses a starting team and assigns nine cards to that team, eight to the other team, seven neutral cards and one assassin. Card IDs are card-1 through card-25. Layout is a 5 x 5 word board.')
h('Clue -> guesses -> next team')
para('Only the current team\'s spymaster can give a clue, and only when no clue is active. The clue is trimmed, limited to 24 characters, and must pass the implemented Arabic Unicode-block regex. Count must be an integer from 1 to 9. A clue matching any unrevealed board word after Arabic normalization is rejected.')
para('The guessing budget is count + 1. Only an agent on the active team can select an unrevealed card or end the turn after a clue. Correct own-team cards reduce the budget and remaining own cards. Exhausting the budget switches team. Neutral or opponent cards switch team, unless revealing the opponent\'s last card has already ended the round.')
table(['Trigger','Authoritative outcome'],[('All of a team\'s words revealed','That team wins: ALL_WORDS'),('Assassin revealed','Selecting team loses immediately: ASSASSIN'),('Agent ends turn','Clear clue and guesses; switch currentTeam'),('Invalid / repeated selection','Reject; do not change the board')],[200,291])
note('Arabic normalization strips harakat, tatweel and selected marks; folds alef variants to alef, alef maqsura to ya, and ta marbuta to ha. Match server behavior exactly if showing client validation hints.')

begin('Codenames: board & Unity screen','PROPOSED PRESENTATION / IMPLEMENTED INFORMATION RULES')
img('assets/game-logos/fak_alshifra_logo.png',52,y,170,115)
para('Reuse the existing illustrated logo. The board below is an English-labeled information diagram; production words remain Arabic.',small,width=302,x=241)
y-=95
types=['R']*9+['B']*8+['N']*7+['X']
for r in range(5):
 for col in range(5):
  idx=r*5+col;x=70+col*92;top=y-r*41
  color=CORAL if types[idx]=='R' else PLUM if types[idx] in ['B','X'] else HexColor('#E7D4AF')
  c.setFillColor(color);c.roundRect(x,top-33,83,33,5,fill=1,stroke=0)
  c.setFillColor(CREAM if types[idx] in ['R','B','X'] else PLUM);c.setFont('ArialBold',9);c.drawCentredString(x+41.5,top-21,types[idx]+' / word '+str(idx+1))
y-=220
note('Diagram groups categories for explanation; the real server shuffles them. R/B are teams, N is neutral and X is assassin. This key view is permitted only for a spymaster.')
para('Screen elements: room/header and connection state; team score/role panels; 25 reusable word-card views; clue and count input for the active spymaster; active clue, remaining guesses and end-turn control for agents; clue history; turn-change feedback; final result with host replay/return controls.')
para('A word card receives only the serialized type. Null means unknown, not neutral. Disabled clicks are helpful UX, but the server must still reject illegal input. Preserve pending clue text during unrelated multiplayer updates; clear it only after successful submission in the same round.')
note('Current serializer detail: unrevealed identities remain hidden from agents even after FINISHED. Do not assume a full end-game key is sent to every player. Adding one requires an explicit server change.')

begin('Scorpion Night: setup & dealing',sources='werewolf.js: createSetupSession / confirmSetup / createSession; scorpionRoles.js')
para('Scorpion Night is a single-night hidden-role game. A round uses 4-16 players, one card per frozen player seat and exactly three center cards. There is one discussion and one final vote; the current module does not loop through repeated night/day elimination cycles.')
para('Host Start opens SETUP with an empty selectedCards list. Everyone can see the selection; only the host can toggle or confirm cards. Cards have physical selection keys such as MASON:0 and MASON:1, so repeated role types can be selected or removed independently.')
table(['Deck rule','Implementation'],[('Deck size','Exactly player count + 3'),('Scorpion presence','At least one SCORPION or SCORPIONESS'),('Companions','MASON count is either zero or exactly two'),('Ordinary unique roles','One copy each except MASON / VILLAGER'),('Villager copies','3 at up to 13 players; 4 / 5 / 6 at 14 / 15 / 16 players'),('Connected seats','All frozen seats must still be connected on confirmation')],[160,331])
para('Confirmation validates, shuffles and creates physical card records. Every card has a stable ID, printed role, optional copied role and artwork variant. startingCards stores initial ownership; assignments stores current ownership; center stores three card IDs. Original roles remain separate from card movement.')
para('No role assignments exist during setup. After dealing, each player receives only their own starting role and the public seat arrangement. The shared back image must be used for every face-down card.')
note('Scorpion setup starts inside an ACTIVE room status. SETUP is a game phase, not a second room lobby. Replay starts a fresh empty card selection.')

begin('Scorpion Night: phase machine',sources='werewolf.js: startNightStep / enterNight / tick; RoomManager.armWerewolfTimeout')
flow([('SETUP -> REVEAL','Host confirms valid deck; own-role reveal, ready flags and 20-second timeout'),('NIGHT','Selected role order only; private authorized actions; narration gates input'),('DISCUSSION','Dawn announcement -> 300 seconds; 60- and 30-second warnings'),('VOTING','Opening announcement -> 65 seconds; secret one-time votes'),('RESULT','Resolve using final cards; reveal roles, center, votes and recap')])
para('REVEAL cannot finish before five seconds. After five seconds it may progress when all seats are ready; otherwise it proceeds at the 20-second deadline. The host cannot skip the minimum or a live timed phase.')
para('Each night step opens after its opening audio duration plus 350 ms, then has a 17-second window. A closing cue is scheduled before the deadline, reserving at least three seconds or closing duration + 350 ms. The night introduction precedes the first role announcement.')
para('Discussion and voting clocks begin after their announcements plus the same margin. Discussion can end early only when all currently connected seats mark ready-vote. Voting resolves when all currently connected seats vote, or when its deadline expires. Client playback failures never stop server timing.')

begin('Scorpion Night: illustrated role catalog','EXISTING PROJECT ART / ROLE ID REFERENCE',sources='scorpionRoles.js; mobile/constants/scorpionRoleSources.js')
cards=[('MIMIC','01-muqallid.png'),('SCORPION','02-aqrab.png'),('SCORPIONESS','03-aqraba.png'),('MINION','04-helper.png'),('MASON','05-sahab-1.png'),('SEER','07-arrafa.png'),('ROBBER','08-harami.png'),('TROUBLEMAKER','09-qallab.png'),('DRUNK','10-sakran.png'),('INSOMNIAC','11-bint-alleil.png'),('VILLAGER','12-muwatin-1.png'),('HUNTER','15-fazza.png'),('TANNER','16-kabsh-alfida.png'),('CARD BACK','17-card-back.png')]
start=y
for i,(label,file) in enumerate(cards):
 col=i%5; row=i//5; x=52+col*99; top=start-row*174
 img('assets/scurbion nights assets/'+file,x,top,91,143)
 c.setFillColor(PLUM);c.setFont('ArialBold',7.1);c.drawCentredString(x+45.5,top-155,label)
y=start-3*174-2
para('These are existing source images, not regenerated illustrations. Companion artwork has a second variant. Villager copies currently share one illustration. Preserve role ID, physical card ID and art variant as separate concepts.',small)
note('Art must never reveal a private role on another player\'s face-down card, in a loading placeholder, animation or reconnect flash.')

begin('Scorpion abilities: recognition & copy',sources='werewolf.js: selectedNightOrder / enterStep / action; scorpionRoles.js')
table(['Role','Implemented rule'],[
('MIMIC','Acts first. Copies another player\'s original role onto its own physical card; cannot copy itself or MIMIC. The copied identity follows that card through swaps.'),('SCORPION','Recognizes starting effective scorpion partners, including a Mimic copying a scorpion. If alone, may inspect one center card.'),('SCORPIONESS','Recognizes partners when not alone. If alone, compares two distinct center cards\' affiliations and learns only same-team versus different-team. No exact roles or swap.'),('MINION','Learns starting scorpion identities. Scorpions do not learn this helper\'s identity. Uses ack to confirm.'),('MASON','Two selected companion cards. Starting effective companions recognize each other, including a Mimic who copied MASON. Uses ack.')],[100,391])
h('Mimic timing is a special rule')
para('Copied SEER, ROBBER, TROUBLEMAKER or DRUNK acts immediately during the MIMIC step after copying, using another role request. Copied MINION inserts a private COPIED_HELPER step after Mimic. Copied INSOMNIAC appends a private COPIED_NIGHT_GIRL step at the end. Only needed follow-up phases are inserted.')
para('Copied SCORPION/SCORPIONESS participates in the shared scorpion recognition phase. Copied MASON joins the companion recognition phase. Other copied identities carry their faction and result behavior without inventing extra night turns.')
note('Night order from selected deck: MIMIC -> SCORPIONS -> MINION -> MASON -> SEER -> ROBBER -> TROUBLEMAKER -> DRUNK -> INSOMNIAC. Omit absent roles; insert the two copy follow-ups only when triggered.')

begin('Scorpion abilities: inspect & exchange',sources='werewolf.js: applyAbility / automaticDrunks / serialize')
table(['Role','Allowed action','Private result'],[
('SEER','Inspect one other player OR two distinct center indices','Exact inspected role(s), target location(s) and artwork variants'),('ROBBER','Swap own card with another player; may skip','Sees role received after swap'),('TROUBLEMAKER','Swap two different other players; may skip','Does not see either role'),('DRUNK','Swap own card with one center index','Does not see received role; auto-random swap on timeout'),('INSOMNIAC','Late-night automatic inspection; ack','Current own role and changed flag'),('VILLAGER','No night action','Village identity; discuss and vote'),('HUNTER','No night action','If eliminated, eliminates the player they voted for'),('TANNER','No night action','Independent objective: be eliminated in final vote')],[91,192,208])
para('Ability authorization is based on the original role / starting effective copied role and the correct phase. Receiving a new card does not grant a new night turn. Final faction and elimination behavior use the role on the card held at resolution.')
para('Each phase/player action key prevents repeated actions. Targets must be legal seats or valid center indices; forbidden self-targets, repeated center indices and duplicate swaps are rejected. Most missed optional inspections do nothing; a missed mandatory Drunk exchange is explicitly automated.')
note('Unity UX: distinguish selecting targets from confirming the action. Keep self-card, other-player and center-card hit areas separate. Show only privateObservation for the active phase, then nightMemory in discussion/voting/results.')

begin('Card identity versus player identity','IMPLEMENTED RULE MODEL / EXPLANATORY DIAGRAM',sources='werewolf.js: cards / startingCards / assignments / original / roleNow')
flow([('At deal','Player A: card7 / ROBBER     |     Player B: card2 / SCORPION'),('Robber action','A swaps assignments with B; physical card identities move'),('After swap','Player A: card2 / SCORPION   |     Player B: card7 / ROBBER'),('At final vote','A is judged as SCORPION; B does not receive a second Robber turn')])
para('Keep three ideas separate: <b>player ID</b> identifies a seat, <b>card ID</b> identifies a physical card, and <b>role ID</b> identifies the effective rules of that card. Moving a card changes the current assignment, not the player\'s original knowledge or turn authorization.')
para('The same distinction applies to a copied card: printed role MIMIC and copyRole describe a card. If that card moves to another player, the copied identity moves with it. roleNow resolves the effective role of the currently assigned card.')
para('Private observations record what was known at a specific time and place. A Seer\'s earlier observation does not silently update when someone swaps the inspected card later. The result recap explains the resolved action history.')
note('PROPOSED: Unity animations consume confirmed transitions and keep secret faces concealed. Do not replicate all assignments to clients merely to animate swaps. Each player animates only the information in their legal personal view.')

begin('Scorpion voting & exact outcomes',sources='werewolf.js: vote / resolve; scorpion-night.test.js')
para('Voting opens after its announcement. Each player has one vote for another frozen seat, with no self-vote and no revision. Vote targets remain private until RESULT. At timeout, absent votes are null in resultVotes; the server does not fabricate a target.')
para('Count votes for each target. If the highest count is less than two, eliminate nobody. Otherwise eliminate every player tied at that highest count. Repeatedly add the target voted for by any eliminated final HUNTER, including copied Hunter cards, until the elimination set stops growing.')
table(['Priority','Condition after Hunter chain','Winner value'],[
('1','Tanner eliminated + any final scorpion eliminated','TANNER_AND_VILLAGE'),('2','Tanner eliminated; no scorpion eliminated','TANNER'),('3','Any final scorpion eliminated','VILLAGE'),('4','At least one final scorpion remains and none eliminated','SCORPIONS'),('5','No scorpion; a final Minion survives and a non-Minion is eliminated','SCORPIONS'),('6','No scorpion; no eliminations','VILLAGE'),('7','Remaining unmatched cases','NONE')],[45,307,139])
para('Example: A and B each receive two votes and all others receive fewer. Both are eliminated. If A holds Tanner and B holds Scorpion at resolution, the result is TANNER_AND_VILLAGE. If all players receive only one vote, there is no elimination before any Hunter check.')
note('Use the server\'s winner enum exactly. A generic "majority wins" rule or the original dealt roles would change this game\'s behavior. The NONE edge outcome must have a deliberate UI message.')

begin('Narration, audio timing & feedback',sources='ScorpionAudioLayer.js; scorpionAudio.js / .web.js; scorpionSfxPlayer.js; scorpionCueDurations.json')
para('IMPLEMENTED: recorded Arabic narration in assets/scorpion-narration, interaction sounds in assets/scorpion-sfx, cue metadata and source mappings in mobile/constants. A cue carries id, at and sequence. Server phase timing uses the measured duration map, with fallbacks for missing durations.')
para('Clients deduplicate using cue sequence/time/ID and reject stale announcements after reconnect. Native playback creates narration players lazily. The web path reuses one gesture-unlocked media element, preserving browser playback permission. Missing audio never blocks game progression.')
para('Sound effects cover dealing, flipping, selection, swaps, voting, timers, dawn and results. Courtyard ambience loops. Narration ducks other effects: ordinary effects to 35% of their nominal volume, emphasis effects to 78%. Native narration nominal volume is 0.96; configured SFX levels remain quieter.')
h('Proposed Unity AudioDirector')
para('Use separate narration, ambience and SFX AudioSources or mixer groups. Map cue IDs to AudioClips and keep the measured durations synchronized with the server. Persist global mute. Stop and release game audio on room/scene exit; do not allocate a decoder for every long recording when the scene loads.')
para('Render all timers from deadline minus corrected server time. Estimate server offset from snapshots; improve it with RTT-aware sampling if a clock-sync endpoint is added. A local countdown never advances the authoritative phase. Reconnect restores current phase and plays only a still-relevant cue.')
note('Private copied-role follow-ups need special care: non-actors see currentRole PRIVATE_ACTION. The Unity client must not expose a copied identity through labels, accessibility text, audio choice or animation. Narration is recorded guidance; live voice chat is a separate unimplemented feature.')

begin('Approved visuals & reusable assets',sources='ASSET_STYLE_GUIDE.md; scorpionCards.js; scorpionAssets.js; GameLogo.js')
img('assets/scurbion nights assets/Midnight Plum Courtyard Board.png',52,y,491,228);y-=243
para('Existing Scorpion courtyard illustration. Use it as the visual reference for the table environment; keep gameplay targets readable over the scene.',small)
table(['Token','Hex','Use'],[('Plum','#351326','Frames, outlines, deep surfaces and title shadows'),('Coral','#E75A3C','Active controls and expressive emphasis'),('Mustard','#F2B529','Highlights and secondary accents'),('Cream','#FFF0CF','Paper, card faces and readable light surfaces')],[85,90,316])
para('Preserve warm illustrated tabletop box art, original expressive portraits, parchment framing, chunky corners and light paper texture. Keep logos at 768 x 512 PNG, 3:2, with 5-7% safe margins. Validate readability at 320 x 213. Scorpion cards render at 5:7 width-to-height; fit artwork without distorting or cropping text.')
note('Arabic QA is mandatory in Unity: shaping, connected letters, RTL order, mixed numbers/punctuation, legibility and correct titles. Use an Arabic-capable text pipeline and verify on real devices. Do not assume right alignment alone provides shaping.')

begin('Unity scenes & prefab structure','PROPOSED UNITY IMPLEMENTATION')
table(['Scene / layer','Responsibility','Reusable views'],[
('Bootstrap','Configuration, persistent session, transport, snapshot store, settings','Connection / error overlays'),('Home','Name entry, create/join, invite parsing, endpoint settings','Brand header, input and primary button'),('Lobby','Player list, host controls, two-game picker, room QR/code','Player tile, team panel, GameLogoTile'),('Codenames','5 x 5 board, clue input, turn controls, history','WordCard, CluePanel, TeamCounter'),('Scorpion Night','Setup -> reveal -> night -> discussion -> voting -> result','RoleSelectionCard, PlayerSeat, CenterCard, PrivateResultPanel'),('Result overlays','Replay, return, roles/votes recap','ResultBanner, ConfirmDialog')],[101,206,184])
para('Keep persistent services in Bootstrap, using a single scene root or another deliberate lifetime pattern. Load the current game view from selectedGameId and status. Prefer separate screen presenters over one large component that owns networking, audio, layout and game rules.')
para('For this card-focused UI, uGUI with prefab card views is a practical proposal. Unity offers multiple UI systems; choose one after a small Arabic text, card animation and responsive-layout prototype. Record the exact Editor and package versions when implementation starts. R4 on page 28 compares UI systems.')
note('No Unity project/version is pinned by this document. The recommendation is an architecture, not a claim that a specific package or Socket.IO client has been installed and verified.')

begin('Unity services, data & ownership','PROPOSED UNITY IMPLEMENTATION')
table(['Component','Owns','Must not own'],[
('IGameTransport','Connect/disconnect, EmitWithAck, state/error events','Game winner calculation'),('SessionService','Room/player identity, token, restore/clear','Hidden assignments for all players'),('RoomService','Shared commands and lobby projection','Rendering card faces'),('SnapshotStore','Latest personal snapshot and change notifications','Authoritative rule state'),('ServerClock','Offset estimate, corrected now, remaining time','Advancing server phases'),('GameRouter','Selected game and room-status navigation','Long-lived socket callbacks per screen'),('CodenamesPresenter','Board and role-dependent controls','Shuffling or truth of hidden types'),('ScorpionPresenter','Phase UI, local target draft, private view','Resolving swaps or vote outcomes'),('AudioDirector','Cue mapping, mute, deduplication, stale rejection','Holding up the server clock'),('AssetCatalog','Role/logo/card-back mappings and variants','Sensitive live role ownership')],[110,203,178])
para('DTO groups: RoomSnapshot + PublicPlayer; CodenamesView + WordCard + Clue; ScorpionView + Cue + Observation + Result. Keep original role, copied role, public lobby role and final role distinct. Use nullable/optional fields rather than defaulting every absent value to zero or an empty role.')
para('ScriptableObject assets may hold static role definitions, artwork references, audio mappings and theme tokens. Runtime player assignments and tokens belong in session/state services. Do not save credentials or live secret state into project assets.')
note('JSON dictionaries such as assignments, votes and remainingCards need explicit serializer support. Preserve server timestamps in milliseconds without converting through 32-bit integers.')

begin('Unity UI behavior & player journey','PROPOSED UNITY IMPLEMENTATION / CURRENT FLOW PARITY')
flow([('Launch -> create / join -> lobby','Load name and mute; resolve invite; connect; show room and host'),('Select exactly one of the two games','Host chooses CODENAMES or WEREWOLF; everyone sees selection'),('Play according to personal snapshot','Codenames team role or Scorpion phase decides available controls'),('Results -> replay / shared lobby','Keep the same room, connection and group; reset round-local input')])
para('Use safe-area-aware layouts and test narrow phones, tablets and wide screens. Scorpion\'s table must accommodate 4-16 stable seats and three center cards. Prefer a readable compact seat layout or scrolling roster over shrinking names and targets until they become unusable.')
para('When sending a command, show pending feedback and prevent accidental duplicate taps. On rejection, preserve useful input and display the server message. On timeout, show uncertain connection status and reconcile state. Never show a successful swap or vote solely because its send method returned.')
para('Provide contrast, sufficiently large touch targets, labels alongside team colors, readable Arabic body fonts, reduced-motion handling and mute controls. Visual effects should be soft flips, lifts, paper texture and brief glows. Animations must end in the received state even when several updates arrive quickly.')
note('Test resume from background during narration, rotation during target selection and a new phase arriving while a confirmation is pending. Clear stale selections without erasing valid drafts on every ordinary snapshot.')

begin('Migration sequence & completion gates','PROPOSED IMPLEMENTATION PLAN')
table(['Stage','Deliverable','Gate before continuing'],[
('1. Freeze the contract','Record this snapshot; keep existing server and tests','Document event payloads and privacy fixtures'),('2. Transport spike','Unity client connects, creates, joins and restores','Works on every intended target; acknowledgements verified'),('3. Shared shell','Bootstrap, settings, lobby, invites, host controls','Two devices stay in the same room through reconnect'),('4. Codenames slice','Role assignment, clues, 25 cards, turn/results','Agent cannot receive hidden key; all outcomes match server'),('5. Scorpion setup','Card catalog, N+3 validation, secret deal','4/13/16-player setups and duplicate physical cards work'),('6. Scorpion night','All abilities, copy branches, timers and private views','Scripted swaps and observations match source tests'),('7. Scorpion finish','Discussion, secret voting, Hunter/Tanner outcomes','Timeouts, ties and final-card rules match'),('8. Presentation','Approved assets, Arabic, audio and responsive layouts','Real-device readability and reconnect audio verified'),('9. Two-game release','Backend allowlist, target builds and deployment','Neither UI nor server accepts out-of-scope games')],[80,204,207])
para('If a C# authoritative server is required later, port pure rules before networking. Reproduce deterministic fixture scenarios with a controlled random source and explicit timestamps. Keep the JS server as a comparison oracle until the C# version passes equivalent rule and privacy tests.')
note('This is a proposed work sequence with observable gates, not an implementation schedule or effort estimate. The current task creates the handoff PDF only.')

begin('Deployment & operational requirements',sources='server/Dockerfile; compose.yaml; createServer.js; DEPLOYMENT.md')
para('IMPLEMENTED: Node >=22.13 server, Express and Socket.IO; default bind 0.0.0.0:3001. Environment variables are HOST, PORT and CORS_ORIGIN. The Dockerfile installs production dependencies, runs as node, exposes 3001 and checks /health. Compose publishes port 3001 and uses restart: unless-stopped.')
para('GET /health reports service status, room count, game IDs, catalogue version and uptime. GET /api/rooms/:roomCode reports existence/status/playerCount without private game data. These are HTTP endpoints, not replacements for the realtime action channel.')
h('Proposed production setup')
para('Place the game server behind HTTPS with WebSocket upgrade support. Configure the Unity app with the public endpoint per environment. A phone\'s localhost points to the phone, not the development computer. Use a reachable LAN address for local device tests and a public TLS endpoint for remote tests.')
para('Restrict allowed web origins as appropriate. Add rate limits and payload validation at the realtime boundary before public release. The 32 KB Express JSON limit does not itself constrain Socket.IO event bodies. Keep session tokens out of logs, analytics and share links.')
para('A second server process does not automatically share RoomManager state. Scaling needs deliberate room ownership/routing and state persistence or coordination. A Socket.IO broadcast adapter alone does not synchronize the in-memory rules or timers. Plan graceful draining before deploying changes that would terminate active games.')
note('Backend hardening and durable restart recovery are proposed work. Existing default CORS is "*" when no origin is configured. Do not describe the inspected server as a complete production security or persistence system.')

begin('Validation & release acceptance',sources='server/test/multiplayer.test.js; scorpion-night.test.js; scorpion-audio-flow.test.js; stability.test.js')
para('<b>Executed on 31 October 2026:</b> 39 tests passed, 0 failed across the four listed files using Node\'s test runner with concurrency 1. The stability file also contains three checks for games outside this document\'s scope. These results validate the existing JavaScript paths, not an unbuilt Unity client.')
table(['Area','Required Unity / backend acceptance scenarios'],[
('Room lifecycle','Host-only controls; duplicate names; late-join rejection; replay and return retain group'),('Transport','Ack success/error/timeout; disconnect; token restore; obsolete socket rejected; background resume'),('Codenames','9/8/7/1 board; private spymaster key; clue validation; own/opponent/neutral/assassin results'),('Setup','N+3 cards; paired Masons; scorpion required; 4-16 connected seats; unique card selection keys'),('Scorpion abilities','Every role; immediate Mimic abilities; private follow-ups; lone scorpioness; mandatory Drunk timeout'),('Results','No self-vote; no repeated vote; abstentions; highest-vote ties; Hunter chain; Tanner/shared/none outcomes'),('Privacy','Capture each player\'s actual JSON; no hidden roles, other votes or raw card graph before result'),('Clock + audio','No early action; duration-aware gates; warnings once; stale cue skipped after reconnect'),('Presentation','Arabic shaping/RTL; safe areas; 4/16 seats; readable cards; mute; no private-face flashes')],[99,392])
note('Suggested release evidence: target device/build IDs, server revision, captured sanitized snapshots, pass/fail scenario checklist and a complete two-device playthrough of each game. Do not promote a passing backend suite into a claim of Unity build readiness.')

begin('Source map & official references')
table(['Source group','Repository paths / purpose'],[
('Shared backend','server/src/createServer.js; realtime/socketHandlers.js; game/RoomManager.js; game/errors.js'),('Codenames rules','server/src/games/codenames.js; game/gameEngine.js; game/constants.js; data/arabicWords.js'),('Scorpion rules','server/src/games/werewolf.js; scorpionRoles.js; scorpionCueDurations.json'),('Client state + routes','mobile/context/GameContext.js; services/socket.js; navigation/AppNavigator.js; screens/GameSessionScreen.js'),('Screens + components','mobile/screens/GameScreen.js; WerewolfScreen.js; LobbyScreen.js; components/WerewolfRoleSetup.js; ScorpionPokerCard.js'),('Audio + mappings','mobile/services/scorpionAudio.js and .web.js; scorpionSfxPlayer.js; constants/scorpion*Sources.js'),('Visual + operations','ASSET_STYLE_GUIDE.md; SCORPION_ASSETS_AUDIO_GUIDE.md; DEPLOYMENT.md; compose.yaml; server/Dockerfile')],[105,386])
para('Repository paths above are relative to ShoNel3b. Their implementations are the primary evidence for current behavior. Snapshot: commit 3708df9; checkout was clean before documentation generation.',small)
refs=[('R1 - Expo SDK 57 reference','https://docs.expo.dev/versions/v57.0.0/'),('R2 - Socket.IO 4 introduction / protocol compatibility','https://socket.io/docs/v4/'),('R3 - Unity Web networking constraints','https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-networking.html'),('R4 - Unity UI system comparison','https://docs.unity3d.com/6000.0/Documentation/Manual/UI-system-compare.html')]
for title,url in refs:
 para(f'<b>{title}</b><br/><link href="{url}" color="#7A302E">{escape(url)}</link>',small)
note('Official references consulted 31 October 2026. Unity links are reference material, not an Editor version lock. Migration/service decomposition and proposed gates are engineering recommendations derived from the inspected system.')

begin('Asset manifest & final handoff notes',sources='assets/; mobile/constants/scorpionRoleSources.js; scorpionAudioSources.js; scorpionNarrationSources.js')
assetroot=ROOT/'assets/scurbion nights assets'
rows=[]
for file in sorted(assetroot.glob('*.png')):
 with PILImage.open(file) as im: dims=f'{im.width} x {im.height}'
 rows.append((file.name,dims))
table(['Scorpion source image (folder: assets/scurbion nights assets)','Pixels'],rows,[369,122])
snd=len(list((ROOT/'assets/scorpion-sfx').glob('*.mp3')))
narr=len(list((ROOT/'assets/scorpion-narration').glob('*.mp3')))
para(f'Audio inventory: {snd} SFX MP3 files and {narr} narration MP3 files. Runtime use is determined by source maps and cue metadata; file presence alone does not imply every recording is used in every round.',small)
para('Current runtime logos: assets/game-logos/werewolf_logo.png and fak_alshifra_logo.png, both 768 x 512. codenames_logo.png is the older approved family reference; GameLogo.js currently maps CODENAMES to fak_alshifra_logo.png. Preserve original files and import optimized Unity copies without changing the approved aspect ratio.',small)
note('Handoff boundary: keep game rules, secrets and clocks authoritative; reuse approved images/audio; rebuild presentation and platform integrations in Unity; restrict the target product to CODENAMES and WEREWOLF. No project gameplay files were changed for this document.')

c.save()
doc=fitz.open(OUT)
assert len(doc)==29,len(doc)
# Render every page and a contact sheet for visual QA.
thumbs=[]
for i,p in enumerate(doc):
 pix=p.get_pixmap(matrix=fitz.Matrix(1,1),alpha=False)
 pix.save(str(TMP/f'page-{i+1:02}.png'))
 im=PILImage.frombytes('RGB',[pix.width,pix.height],pix.samples)
 im.thumbnail((238,337));thumbs.append(im)
sheet=PILImage.new('RGB',(4*258,8*367),'#D8CFC3')
from PIL import ImageDraw
d=ImageDraw.Draw(sheet)
for i,im in enumerate(thumbs):
 x=(i%4)*258+10; yy=(i//4)*367+10;sheet.paste(im,(x,yy));d.text((x,yy+340),str(i+1),fill='black')
sheet.save(TMP/'contact-sheet.jpg')
print(json.dumps({'pdf':str(OUT),'pages':len(doc),'bytes':OUT.stat().st_size,'toc':toc},indent=2))

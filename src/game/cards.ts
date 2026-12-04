// The 21 BAHATI NASIBU and 21 VITUKO VYA MAISHA cards of the Special Edition, word for word from the printed decks.

export type Deck = 'chance' | 'chest'
export type CardAction =
  | { t: 'advance'; to: number }                 // move forward to a space (collect salary when passing NENDA)
  | { t: 'nearestStation'; double: boolean }
  | { t: 'nearestUtility' }                      // owner gets 10,000 × a fresh dice roll
  | { t: 'jailFree' }
  | { t: 'gotojail' }
  | { t: 'back'; n: number }
  | { t: 'money'; amount: number }               // + from bank, − to bank
  | { t: 'payEach'; amount: number }             // pay every other player
  | { t: 'collectEach'; amount: number }         // every other player pays you
  | { t: 'repairs'; house: number; ghorofa: number }
  | { t: 'payUtilityOwner'; space: number; amount: number } // pay the owner of a utility (or the bank if none)
  | { t: 'quiz'; fine: number; answer: string }  // Special Edition question — answer or pay the fine

export type Card = { id: string; deck: Deck; text: string; action: CardAction; special?: boolean }

export const DECK_NAME: Record<Deck, string> = { chance: 'Bahati Nasibu', chest: 'Vituko vya Maisha' }

export const CHANCE: Card[] = [
  { id: 'c1', deck: 'chance', text: 'Kutokea hapo ulipo, pitiliza mpaka ufike "NENDA".', action: { t: 'advance', to: 0 } },
  { id: 'c2', deck: 'chance', text: 'Kutokea hapo ulipo, pitiliza mpaka ufike MBEZI BEACH RAINBOW. Pokea 200,000tsh kutoka benki iwapo ukipita "NENDA".', action: { t: 'advance', to: 24 } },
  { id: 'c3', deck: 'chance', text: 'Kutokea hapo ulipo, pitiliza mpaka ufike KIGAMBONI. Pokea 200,000tsh kutoka benki iwapo ukipita "NENDA".', action: { t: 'advance', to: 11 } },
  { id: 'c4', deck: 'chance', text: 'Nenda mbele mpaka ufike kwenye KITUO CHA MWENDOKASI MBEZI KIMARA. Pokea 200,000tsh kutoka benki iwapo ukipita "NENDA".', action: { t: 'advance', to: 5 } },
  { id: 'c5', deck: 'chance', text: 'Kutokea hapo ulipo, pitiliza mpaka ufike MASAKI.', action: { t: 'advance', to: 39 } },
  { id: 'c6', deck: 'chance', text: 'Nenda mbele mpaka ufike kwenye KITUO CHA MWENDOKASI kilichopo karibu yako. Iwapo kituo hicho kimemilikiwa, mlipe mmiliki mara mbili (2) ya kodi anayostahili.', action: { t: 'nearestStation', double: true } },
  { id: 'c7', deck: 'chance', text: 'Nenda mbele mpaka ufike kwenye KAMPUNI iliyopo karibu yako. Iwapo kampuni hio imemilikiwa, mlipe mmiliki kodi ambayo ni mara elfu kumi (10,000) ya nambari uliyopata kwenye kete. Kwa mfano, ukipata namba 8 baada ya kucheza kete, utatakiwa kulipa kiasi cha 80,000tsh.', action: { t: 'nearestUtility' } },
  { id: 'c8', deck: 'chance', text: 'Umesamehewa na Muheshimiwa Raisi. Hifadhi kadi hii na uitumie kutoka, pale uendapo SEGEREA.', action: { t: 'jailFree' } },
  { id: 'c9', deck: 'chance', text: 'Luku nyumbani kwenu imeisha. Ongeza umeme kwa kumlipa mmiliki wa KAMPUNI YA TANESCO 15,000tsh. Kama kampuni hii haina mmiliki, basi ilipe benki 15,000tsh.', action: { t: 'payUtilityOwner', space: 12, amount: 15_000 } },
  { id: 'c10', deck: 'chance', text: 'Nenda mbele mpaka ufike kwenye KITUO CHA MWENDOKASI kilichopo karibu yako.', action: { t: 'nearestStation', double: false } },
  { id: 'c11', deck: 'chance', text: 'Umekamatwa ukikwepa kulipa kodi TRA. Nenda SEGEREA moja kwa moja. Usipokee 200,000tsh iwapo ukipita "NENDA".', action: { t: 'gotojail' } },
  { id: 'c12', deck: 'chance', text: 'Majengo yako yote yanahitaji kupuliziwa dawa. Kwa kila nyumba lipa benki 25,000tsh. Na kwa kila ghorofa lipa benki 100,000tsh.', action: { t: 'repairs', house: 25_000, ghorofa: 100_000 } },
  { id: 'c13', deck: 'chance', text: 'Rudi nyuma nafasi tatu (3).', action: { t: 'back', n: 3 } },
  { id: 'c14', deck: 'chance', text: 'Wenzako wameishiwa vifurushi vya simu. Wawezeshe kujiunga tena. Mpe kila mchezaji 20,000tsh.', action: { t: 'payEach', amount: 20_000 } },
  { id: 'c15', deck: 'chance', text: 'Umeshinda mchezo wa bahati nasibu. Pokea 150,000tsh kutoka benki.', action: { t: 'money', amount: 150_000 } },
  { id: 'c16', deck: 'chance', text: 'Rafiki yako wa siku nyingi amekukumbuka. Amekurushia salio kwenye simu. Pokea 50,000tsh kutoka benki.', action: { t: 'money', amount: 50_000 } },
  { id: 'c17', deck: 'chance', special: true, text: 'Taja mwaka ambao mji mkuu wa Tanzania ulihamishwa kutoka Dar es Salaam kwenda Dodoma. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: '1973 — mwaka ambao uamuzi wa kuhamishia mji mkuu Dodoma ulifanyika.' } },
  { id: 'c18', deck: 'chance', special: true, text: 'Mnara wa Askari jijini Dar ulizinduliwa mwaka 1927. Wataarifu wenzako huu mnara unaashiria nini. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: 'Kumbukumbu ya wanajeshi wa Kitanzania (Askari) waliopambana kwenye Vita Kuu ya Kwanza ya Dunia.' } },
  { id: 'c19', deck: 'chance', special: true, text: 'Kuna tarehe maalumu duniani ya kusherekea lugha ya Kiswahili (Kiswahili Day). Taja tarehe hii. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: '7 Julai — Siku ya Kiswahili Duniani.' } },
  { id: 'c20', deck: 'chance', special: true, text: 'Mpaka sasa, Tanzania imeshakuwa na Maraisi 6. Taja Maraisi hawa wote kwa mpangilio sahihi ukianza na wakwanza. Lipa benki faini ya 50,000tsh usipoweza.', action: { t: 'quiz', fine: 50_000, answer: 'Julius K. Nyerere, Ali Hassan Mwinyi, Benjamin W. Mkapa, Jakaya M. Kikwete, John P. Magufuli, Samia Suluhu Hassan.' } },
  { id: 'c21', deck: 'chance', special: true, text: 'Lugha ya Kiswahili ni mchanganyiko wa lugha za asili pamoja na lugha 5 za nje. Taja lugha 3 kati ya hizi tano za nje. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: 'Kiarabu, Kireno, Kijerumani, Kihindi, Kiingereza (tatu yoyote).' } },
]

export const CHEST: Card[] = [
  { id: 'v1', deck: 'chest', text: 'Kutokea hapo ulipo, pitiliza mpaka ufike "NENDA".', action: { t: 'advance', to: 0 } },
  { id: 'v2', deck: 'chest', text: 'Babu na Bibi yako wamekuachia hela kwenye wosia. Pokea 100,000tsh kutoka benki.', action: { t: 'money', amount: 100_000 } },
  { id: 'v3', deck: 'chest', text: 'Mwanao anahitaji huduma za hospitali. Lipa benki 50,000tsh.', action: { t: 'money', amount: -50_000 } },
  { id: 'v4', deck: 'chest', text: 'Umesamehewa na Muheshimiwa Raisi. Hifadhi kadi hii na uitumie kutoka, pale uendapo SEGEREA.', action: { t: 'jailFree' } },
  { id: 'v5', deck: 'chest', text: 'Umekamatwa ukitoa rushwa. Nenda SEGEREA moja kwa moja. Usipokee 200,000tsh iwapo ukipita "NENDA".', action: { t: 'gotojail' } },
  { id: 'v6', deck: 'chest', text: 'Rafiki yako unayemdai amekulipa hela yako. Pokea 20,000tsh kutoka benki.', action: { t: 'money', amount: 20_000 } },
  { id: 'v7', deck: 'chest', text: 'Umeokota hela barabarani. Pokea 50,000tsh kutoka benki.', action: { t: 'money', amount: 50_000 } },
  { id: 'v8', deck: 'chest', text: 'Unafunga ndoa karibuni. Kila mchezaji akupe 10,000tsh kama mchango wa harusi.', action: { t: 'collectEach', amount: 10_000 } },
  { id: 'v9', deck: 'chest', text: 'Ndugu yako anaumwa. Lipa benki 100,000tsh kwa ajili ya huduma za hospitali.', action: { t: 'money', amount: -100_000 } },
  { id: 'v10', deck: 'chest', text: 'Likizo imeisha, mwanao amefungua shule. Lipa benki 50,000tsh kama malipo ya ada ya awamu ya kwanza.', action: { t: 'money', amount: -50_000 } },
  { id: 'v11', deck: 'chest', text: 'Mtu amekosea kutuma hela kwa rafiki yake ikaja kwako. Pokea 25,000tsh kutoka benki.', action: { t: 'money', amount: 25_000 } },
  { id: 'v12', deck: 'chest', text: 'Ndugu yako aliyopo Ulaya amekutumia hela ya matumizi. Pokea 200,000tsh kutoka benki.', action: { t: 'money', amount: 200_000 } },
  { id: 'v13', deck: 'chest', text: 'Halmashauri inakudai malipo ya huduma za taka taka. Kwa kila nyumba lipa benki 40,000tsh. Na kwa kila gorofa lipa benki 110,000tsh.', action: { t: 'repairs', house: 40_000, ghorofa: 110_000 } },
  { id: 'v14', deck: 'chest', text: 'Umeingiza mkono mfukoni, ukakuta hela uliyoisahau. Pokea 10,000tsh kutoka benki.', action: { t: 'money', amount: 10_000 } },
  { id: 'v15', deck: 'chest', text: 'Biashara yako ya Boda Boda imevuma. Dereva kakuletea hela ya mwezi. Pokea 100,000tsh kutoka benki.', action: { t: 'money', amount: 100_000 } },
  { id: 'v16', deck: 'chest', text: 'Pesa yako kwenye kikundi cha ushirika imezaa riba. Pokea 100,000tsh kutoka benki.', action: { t: 'money', amount: 100_000 } },
  { id: 'v17', deck: 'chest', special: true, text: 'Umeangusha karanga za machinga barabarani. Lipa benki 20,000tsh ya usumbufu.', action: { t: 'money', amount: -20_000 } },
  { id: 'v18', deck: 'chest', special: true, text: 'Mji wa Dar es Salaam una wilaya 5. Taja wilaya zote hizi. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: 'Ilala, Kinondoni, Temeke, Ubungo, Kigamboni.' } },
  { id: 'v19', deck: 'chest', special: true, text: 'Taja makabila 7 ya Kitanzania. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: 'Mfano: Wasukuma, Wachagga, Wahaya, Wanyamwezi, Wamakonde, Wazaramo, Wamasai, Wahehe, Wagogo, Wanyakyusa…' } },
  { id: 'v20', deck: 'chest', special: true, text: 'Lugha ya Kiswahili inazungumzwa kwenye nchi zaidi ya 14 duniani. Taja nchi 6 zinazozungumza Kiswahili nje ya Tanzania. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: 'Mfano: Kenya, Uganda, Rwanda, Burundi, DR Kongo, Msumbiji, Somalia, Komoro, Sudan Kusini, Malawi, Zambia, Oman.' } },
  { id: 'v21', deck: 'chest', special: true, text: 'Mji wa Dar es Salaam una maeneo maarufu mengi. Taja maeneo 7 yanayopatikana jijini Dar ambayo hayapo kwenye ubao. Lipa benki faini ya 20,000tsh usipoweza.', action: { t: 'quiz', fine: 20_000, answer: 'Mfano: Kariakoo, Posta, Mwenge, Ubungo, Tegeta, Kunduchi, Coco Beach, Sinza, Tabata, Kurasini, Temeke, Buguruni.' } },
]

export const CARDS: Record<string, Card> = Object.fromEntries([...CHANCE, ...CHEST].map(c => [c.id, c]))

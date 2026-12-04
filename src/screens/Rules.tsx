import { useState } from 'react'
import { useGame } from '../store'
import { BOARD, OWNABLE } from '../game/board'
import { CHANCE, CHEST } from '../game/cards'
import { TOKENS, PLAYER_COLORS } from '../game/tokens'
import { Banknote, CardBack, CardFront, DENOMS, Deed, Kanga, Squiggle } from '../components/brand'
import { Icon, Piece } from '../components/icons'
import { Seg } from '../components/ui'

type Tab = 'kanuni' | 'hati' | 'kadi' | 'pesa' | 'tokeni'

const SECTIONS: { h: string; p: (string | string[])[] }[] = [
  { h: 'Utangulizi', p: [
    'BONGOPOLY ni mchezo unaojaribu kufuata hali halisi ya maisha ya kiuchumi ya kila siku katika jiji la Dar es Salaam, Tanzania.',
    'Jina BONGOPOLY limetokana na "BONGO" — jina ambalo wazawa wa Dar wamelipa jiji lao, kutoka neno "UBONGO": ili kuishi Dar, lazima uwe mjanja.',
    'Wachezaji wanunua, wanauziana na kukodishana mali ili kujikuza kiuchumi huku wakipambana na misukosuko ya maisha ya mjini — kwenye maeneo halisi na maarufu ya jiji.',
  ] },
  { h: 'Historia fupi ya Dar es Salaam', p: [
    'Dar es Salaam ndilo jiji kubwa zaidi Afrika Mashariki. Lilianza kama kijiji kidogo cha wavuvi kiitwacho "Mzizima" (kijiji chenye afya), kituo cha biashara kwa wafanyabiashara wa Bahari ya Hindi kutoka Uarabuni, India, Ulaya na Afrika.',
    'Mwaka 1866, Sultani Majid bin Said wa Zanzibar alikiita "Dār as-Salām" — Makao ya Amani. Mchanganyiko wa watu wa asili mbalimbali ukazaa utamaduni wa kipekee na lugha ya Kiswahili, "Lugha ya Pwani".',
  ] },
  { h: 'Maandalizi ya mchezo', p: [
    'Kila mchezaji anachagua tokeni yake na kuiweka kwenye "NENDA". Kadi za BAHATI NASIBU na VITUKO VYA MAISHA zinachangwa.',
    'Benki inampa kila mchezaji mtaji wa 1,500,000tsh: 500,000 ×2, 100,000 ×4, 50,000 ×1, 20,000 ×1, 10,000 ×2, 5,000 ×1, 1,000 ×5.',
    'Lengo: kununua, kuuza na kukodisha mali ili kujikuza kiuchumi. Mchezaji wa mwisho kuepuka kufilisika ndiye mshindi.',
  ] },
  { h: 'Kucheza kete', p: [
    'Rusha kete mbili na sogeza tokeni yako mbele kwa jumla ya nambari, kufuata mshale.',
    'Ukipata nambari zinazofanana (mf. 4 na 4), unarusha tena. Ukipata zinazofanana mara 3 mfululizo, unaenda SEGEREA moja kwa moja.',
    'Kila mchezaji anatakiwa kuzunguka ubao mzima kwanza kabla ya kuanza kununua mali (kanuni hii inaweza kuzimwa kwenye maandalizi).',
  ] },
  { h: 'Unapotua', p: [
    'Mali isiyo na mmiliki (kiwanja, kituo cha mwendokasi au kampuni): unaweza kuinunua kwa bei iliyoandikwa. Usipoinunua, inapigwa mnada na kila mchezaji anaweza kushiriki.',
    'Mali ya mchezaji mwingine: unamlipa kodi kufuata hati miliki. Hakuna kodi kwenye mali iliyo rehani.',
    'BAHATI NASIBU au VITUKO VYA MAISHA: okota kadi, tii kilichoandikwa, kisha irudishe chini ya bunda. Kadi za Toleo Maalum zina maswali — jibu au lipa faini.',
    'KODI YA MAPATO (200,000tsh) na KODI KABAMBE (100,000tsh): lipa benki. MAPUMZIKO ZANZIBAR: pumzika.',
  ] },
  { h: 'Segerea', p: [
    'Ukitua SEGEREA kwa kete, unapita "Njia ya Wageni" tu. Unaingia ndani pale tu: ukitua NENDA SEGEREA, ukiokota kadi inayokuamuru, au ukipata nambari zinazofanana mara 3 mfululizo. Hupokei mshahara ukipelekwa SEGEREA.',
    'Kutoka: pata nambari zinazofanana kwenye zamu yako, lipa dhamana ya 50,000tsh, au tumia kadi ya Msamaha wa Raisi. Baada ya zamu 3 bila zinazofanana, lazima ulipe dhamana na utoke.',
    'Ukiwa SEGEREA bado unapokea kodi kwenye mali zako ambazo haziko rehani.',
  ] },
  { h: 'NENDA', p: ['Kila ukivuka NENDA unapokea mshahara wa 200,000tsh — isipokuwa kadi ikikuamuru vinginevyo.'] },
  { h: 'Umiliki wa mali', p: [
    'Ukimiliki viwanja vyote vya rangi moja, kodi ya kiwanja kitupu kwenye kundi hilo inazidishwa mara mbili — isipokuwa kiwanja chochote cha kundi kiko rehani.',
    'Vituo vya mwendokasi: 25,000 / 50,000 / 100,000 / 200,000tsh kutegemea idadi ya vituo unavyomiliki. Makampuni (TANESCO, DAWASA): mara 4,000 ya kete kwa kampuni moja, mara 10,000 kwa zote mbili.',
  ] },
  { h: 'Kujenga nyumba na ghorofa', p: [
    'Ukimiliki viwanja vyote vya rangi moja unaweza kujenga nyumba wakati wowote wa zamu yako. Jenga kwa usawa — huwezi kuongeza nyumba kwenye kiwanja kimoja kabla vingine vya kundi havijafikia idadi sawa. Huwezi kujenga kama kiwanja chochote cha kundi kiko rehani.',
    'Kiwanja kikiwa na nyumba 4, nyumba ya tano inabadilishwa kuwa ghorofa moja (nyumba 4 zinarudi benki). Kiwanja hakiwezi kuwa na ghorofa zaidi ya moja.',
    'Uhaba wa majengo: benki ina nyumba 32 na maghorofa 12 tu. Yakiisha, subiri mtu arudishe.',
  ] },
  { h: 'Uuzaji wa mali', p: [
    'Unaweza kuuza viwanja vitupu, vituo na makampuni kwa bei mtakayokubaliana. Kiwanja chenye majengo: uza majengo yote benki kwanza. Benki inanunua majengo kwa nusu bei. Wachezaji hawaruhusiwi kuuziana majengo wala kukopeshana hela.',
  ] },
  { h: 'Rehani', p: [
    'Weka mali rehani upate kiasi cha rehani (nusu ya bei) kutoka benki. Uza majengo kwanza. Kutoa rehani unalipa 110% ya kiasi cha rehani.',
    'Mali iliyo rehani bado ni yako, lakini haipati kodi. Ukinunua mali iliyo rehani kutoka kwa mchezaji mwingine, unalipa benki 10% hapo hapo.',
  ] },
  { h: 'Kufilisika', p: [
    'Ukidaiwa kiasi ambacho huwezi kulipa hata baada ya kuuza majengo na kuweka mali rehani, umefilisika na umetoka kwenye mchezo.',
    'Ukifilisiwa na benki: mali zako zote zinarudi benki. Ukifilisiwa na mchezaji: majengo yanauzwa benki kwa nusu bei, na mfilisi anapata hela, hati miliki na kadi zako zote za Msamaha wa Raisi.',
  ] },
  { h: 'Kanuni za mchezo mfupi', p: [
    'Kanuni ya kwanza: kila mchezaji anagawiwa hati miliki mbili mwanzoni na kuzilipia hapo hapo.',
    'Kanuni ya pili: unahitaji nyumba 3 tu kabla ya kujenga ghorofa. Kodi ya ghorofa inabaki kama ilivyo kwenye hati miliki.',
    'Kanuni ya tatu: mchezaji wa pili akifilisika, mchezo unaisha — mwenye thamani kubwa ya mali ndiye mshindi. Pia mnaweza kuweka kikomo cha muda.',
  ] },
  { h: 'Hitimisho', p: ['Hizi ndizo kanuni za BONGOPOLY! Wachezaji wanakaribishwa kubadilisha kanuni ili kuuchangamsha mchezo wapendavyo.'] },
]

export function Rules() {
  const s = useGame()
  const [tab, setTab] = useState<Tab>('kanuni')
  const [deck, setDeck] = useState<'chance' | 'chest'>('chance')
  const w = Math.min(320, window.innerWidth - 48)
  return (
    <div className="app">
      <div className="g-head">
        <button className="icon-btn" onClick={() => s.go(s.g && s.g.phase !== 'over' ? 'game' : 'home')} aria-label="Rudi"><Icon name="back" size={22} /></button>
        <div className="grow"><div className="g-title">Kitabu Cha Kanuni</div><div className="g-sub">BONGOPOLY · Special Edition</div></div>
      </div>
      <div className="tabs-wrap">
        <Seg value={tab} onChange={setTab} options={[{ id: 'kanuni', label: 'Kanuni' }, { id: 'hati', label: 'Hati' }, { id: 'kadi', label: 'Kadi' }, { id: 'pesa', label: 'Pesa' }, { id: 'tokeni', label: 'Tokeni' }]} />
      </div>
      <div className="screen">
        {tab === 'kanuni' && <div className="book">
          <Kanga className="book-cover" band={14}>
            <div className="bc-in"><div className="bt-edition">SPECIAL EDITION <span>2024</span></div><div className="bc-title">BONGOPOLY</div><div className="bc-sub">DAR ES SALAAM</div><div className="bc-k">Kitabu Cha Kanuni</div></div>
          </Kanga>
          <div className="pull card">
            <div className="kicker">Uzalendo wa lugha yetu ya Kiswahili</div>
            <p>Mchezo huu umetengenezwa kwa Kiswahili kusherehekea lugha yetu pendwa — mojawapo ya lugha kumi zinazoongoza kwa kutumika duniani, na ya kwanza barani Afrika, inayozungumzwa na watu zaidi ya milioni 200.</p>
          </div>
          {SECTIONS.map(sec => (
            <section key={sec.h} className="book-sec">
              <h3>{sec.h}</h3>
              <Squiggle width={200} color="#a8432c" />
              {sec.p.map((x, k) => <p key={k}>{x}</p>)}
            </section>
          ))}
        </div>}
        {tab === 'hati' && <div className="gallery">
          {OWNABLE.map(i => <Deed key={i} space={i} width={w} />)}
        </div>}
        {tab === 'kadi' && <>
          <div className="tabs-wrap inner"><Seg value={deck} onChange={setDeck} options={[{ id: 'chance', label: 'Bahati Nasibu' }, { id: 'chest', label: 'Vituko vya Maisha' }]} /></div>
          <div className="gallery">
            <CardBack deck={deck} width={w} />
            {(deck === 'chance' ? CHANCE : CHEST).map(c => <CardFront key={c.id} id={c.id} width={w} />)}
          </div>
        </>}
        {tab === 'pesa' && <div className="gallery">
          <p className="hint center">Benki Kuu ya Bongopoly — noti 8 za Toleo Maalum.</p>
          {[...DENOMS].reverse().map(d => <Banknote key={d} value={d} width={w} />)}
        </div>}
        {tab === 'tokeni' && <div className="tok-list">
          <p className="hint">Tokeni zote 10 za BONGOPOLY Nakala Maalumu zimechaguliwa kuwakilisha vitu vinavyolitambulisha jiji la Dar es Salaam na historia yake.</p>
          {TOKENS.map((t, i) => (
            <div key={t.id} className="tok-item card">
              <Piece id={t.id} color={PLAYER_COLORS[i]} size={56} />
              <div className="grow"><h3>{t.name}</h3>{t.maalum && <span className="chip gold">Toleo Maalum</span>}<p>{t.desc}</p></div>
            </div>
          ))}
        </div>}
        <div style={{ height: 40 }} />
      </div>
    </div>
  )
}
export { BOARD }

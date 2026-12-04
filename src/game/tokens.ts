// The 10 game pieces of the Special Edition (booklet: "Tokeni za Mchezo").
export type TokenId = 'askari' | 'mwenge' | 'mnazi' | 'mkokoteni' | 'daladala' | 'bodaboda' | 'mtumbwi' | 'bajaji' | 'baiskeli' | 'kikapu'

export const TOKENS: { id: TokenId; name: string; maalum?: boolean; desc: string }[] = [
  { id: 'askari', name: 'Mnara wa Askari', desc: 'Mnara unaosimama katikati ya jiji. Ulizinduliwa mwaka 1927 kama kumbukumbu ya wanajeshi wa Kitanzania waliopambana kwenye Vita Kuu ya Kwanza ya Dunia.' },
  { id: 'mwenge', name: 'Mwenge wa Uhuru', desc: 'Mwenge unaoashiria uhuru wa Tanganyika. Ulipandishwa kileleni mwa Mlima Kilimanjaro siku ya uhuru, 9 Disemba 1961, kumulika matumaini nchi nzima.' },
  { id: 'mnazi', name: 'Mnazi', desc: 'Mti maarufu wa Pwani unaopatikana kila kona ya Dar. Wakazi wa Pwani huutumia kwa ujenzi, mapambo na mengi zaidi.' },
  { id: 'mkokoteni', name: 'Mkokoteni', desc: 'Jiji linaloendeshwa na kazi za vibarua — mkokoteni umewarahisishia wabeba mizigo kazi tangu zamani.' },
  { id: 'daladala', name: 'Daladala', maalum: true, desc: 'Usafiri wa umma wa bei nafuu. Umekuwa maarufu tangu serikali ilipoubinafsisha mwaka 1983.' },
  { id: 'bodaboda', name: 'Boda Boda', maalum: true, desc: 'Pikipiki binafsi za kujiajiri. Hazikwami kwenye foleni na mara nyingi ni nafuu kuliko bajaji.' },
  { id: 'mtumbwi', name: 'Mtumbwi', maalum: true, desc: 'Chombo cha majini cha mbao au mnazi. Kina nafasi kubwa kwenye historia ya Pwani — uvuvi na usafiri hadi leo.' },
  { id: 'bajaji', name: 'Bajaji', maalum: true, desc: 'Chombo cha moto cha magurudumu matatu, usafiri mbadala unaowaongezea wakazi kipato.' },
  { id: 'baiskeli', name: 'Baiskeli', maalum: true, desc: 'Usafiri wa bei ndogo wenye historia ndefu Pwani — hadi leo hubeba mizigo na abiria.' },
  { id: 'kikapu', name: 'Kikapu', maalum: true, desc: 'Kibebeo cha bidhaa ndogo ndogo kwenye pilikapilika za kununua na kuuza kila siku jijini.' },
]

// Player colours — the board's colour groups, so pieces read clearly on the orange or blue board.
export const PLAYER_COLORS = ['#e5452b', '#1d5fc4', '#1f9a3e', '#f5b800', '#e64ea3', '#8a4b26', '#3fb4e6', '#7b3fc4', '#f59a23', '#141414']

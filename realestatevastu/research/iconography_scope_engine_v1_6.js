// Research prototype v1.6; REF-002 PDF 161–200. Not a client-facing score.
const records=[
  {
    "id": "R2-014-04",
    "page": 164,
    "scope": "temple_ceremony",
    "kind": "directional_symbolism",
    "finding": "Matsya Purana: ceremonial pavilion east or north of temple."
  },
  {
    "id": "R2-014-04b",
    "page": 165,
    "scope": "temple_ceremony",
    "kind": "directional_symbolism",
    "finding": "Image site north or slightly northeast of temple in consecration context."
  },
  {
    "id": "R2-014-05",
    "page": 165,
    "scope": "temple_ceremony",
    "kind": "guardian_sequence",
    "finding": "Indra, Agni, Yama, Nirrti, Varuna, Vayu, Soma, Isana; additional Brahma and Ananta."
  },
  {
    "id": "R2-014-07",
    "page": 170,
    "scope": "temple_image",
    "kind": "proportion",
    "finding": "Matsya Purana: principal shrine image no more than one-sixteenth of full shrine height."
  },
  {
    "id": "R2-014-09",
    "page": 177,
    "scope": "buddhist_iconography",
    "kind": "colour_symbolism",
    "finding": "West/red; east/blue; south/yellow; north/green; centre/white."
  },
  {
    "id": "R2-014-10",
    "page": 181,
    "scope": "sacred_shrine",
    "kind": "spatial_symbolism",
    "finding": "Central shrine and four corner shrines; arrangements vary with worship preference."
  },
  {
    "id": "R2-014-11",
    "page": 189,
    "scope": "brahma_iconography",
    "kind": "directional_symbolism",
    "finding": "Visnudharmottara: eastern Rgveda, southern Yajurveda, western Samaveda, northern Atharva."
  },
  {
    "id": "R2-014-12",
    "page": 191,
    "scope": "brahma_shrine",
    "kind": "guardian_sequence",
    "finding": "Attendant deity arrangement clockwise from east."
  }
];
function classify(record,context){if(!record||!context||typeof record.scope!=="string")return {status:"unknown",residentialScore:null};return {status:record.scope===context?"contextual_information":"not_applicable",residentialScore:null}}
function restoration({damage,repairVerified,safetyVerified,ritualObserved}={}){if(damage===false)return {physical:"no_damage_reported",ritual:ritualObserved===true?"reported":"not_reported"};if(damage!==true)return {physical:"unknown",ritual:ritualObserved===true?"reported":"not_reported"};return {physical:repairVerified===true&&safetyVerified===true?"repair_and_safety_reported_verified":"unresolved",ritual:ritualObserved===true?"reported":"not_reported"}}
const tests=[records.every(r=>classify(r,"residential").status==="not_applicable"),records.every(r=>classify(r,r.scope).residentialScore===null),classify(null,"residential").status==="unknown",restoration({damage:true,ritualObserved:true}).physical==="unresolved",restoration({damage:true,repairVerified:true,safetyVerified:false}).physical==="unresolved",restoration({damage:true,repairVerified:true,safetyVerified:true}).physical==="repair_and_safety_reported_verified",restoration({}).physical==="unknown",restoration({damage:false}).physical==="no_damage_reported"];
if(!tests.every(Boolean))throw Error("Research control test failure");
console.log(tests.length+" research-control tests passed");

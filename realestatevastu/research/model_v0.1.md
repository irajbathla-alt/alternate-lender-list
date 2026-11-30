# Vastu Property Intelligence — confidential R&D
## Model v0.1 | Source-grounded prototype, not validated or ready for buyer use

### Corpus
REF-001: D. N. Shukla, Vastu-Sastra Vol. I, Hindu Science of Architecture, 827 PDF pages.
REF-002: D. N. Shukla, Vastu-Sastra Vol. II, Hindu Canons of Iconography & Painting, 882 PDF pages.
REF-003: T. Bhattacharyya, The Canons of Indian Art or A Study on Vastuvidya, 524 PDF pages.
Total 2,233 PDF pages. The page register contains every page and any existing extracted text. It is an inventory, not a completed reading. No page has full-page signoff. REF-001 text layer is unreliable; REF-002 is image-only. No external sources used.

### Initial rule register
PDF page and printed page are separate coordinates. References below identify inspected passages, not an exhaustive translation of the classical originals. S.S. = Samarangana Sutradhara as discussed by Shukla.

| ID | Feature | Extracted proposition / context | Source | Treatment |
|---|---|---|---|---|
| G01 | Grid | 81 padas for private houses; 64 for temples in Bhattacharyya's comparison; Aparajitaprccha table gives 81 for residential and 100 for temples/pavilions/palaces | R1 PDF 200 / printed 205; R3 PDF 238 / printed 219 | 9x9 candidate for residence; retain alternative school grids |
| G02 | Centre | Brahma occupies central portion; early texts describe central post and rites | R3 PDF 21 / printed 4, PDF 238 / printed 219 | Record centre use; do not penalize all central columns |
| G03 | Sensitive points | Agni Purana discussion lists twelve marmas and advises against building on marked locations | R1 PDF 195 / printed 200 | Flag intersection; exact coordinates and scope pending |
| G04 | Plot form | Early domestic site descriptions permit quadrangular, square, oblong and in some sources circular shapes | R3 PDF 25 / printed 8, PDF 48 / printed 31, PDF 234 / printed 215 | No universal penalty for non-square shapes |
| G05 | Drainage | Gobhila discussion prefers level site draining east or north | R3 PDF 29 / printed 12 | Traditional alignment; actual drainage independent safety check |
| G06 | Cardinal alignment | Author summarizes orientation to cardinal rather than intercardinal directions; acknowledges constraints | R3 PDF 237 / printed 218 | Record exact bearing; tolerance is a model choice, not classical fact |
| E01 | Entrance | Gobhila associates east with fame/strength, north with children/livestock, south with broad fulfilment, and advises against west/back door | R3 PDF 49 / printed 32; PDF 253 / printed 234 | Source-specific; do not rank all south doors negatively or remove egress |
| E02 | Entrance position | S.S. building bylaws advise against door in middle of house and exactly opposing doors; upper-storey doors should conform to below | R1 PDF 319 / printed 326 | Candidate flags; exact meaning of middle and scope require verse review |
| E03 | Vedha | Road/crossroad, other building, door or tree listed as frontage obstructions | R1 PDF 319 / printed 326; R3 PDF 240 / printed 221 | Record obstruction type; geometry/severity pending |
| H01 | Room relationships | Dining room near kitchen; room dimensions should support furniture and usability | R1 PDF 316 / printed 323 | Functional relationship, not proof of wealth |
| H02 | House form | Text distinguishes interior Sala and exterior Alinda, and gives a variety of model houses | R1 PDF 315–317 / printed 322–324 | Capture house typology; do not force traditional courtyard plan on modern dwelling |
| H03 | Defects | Wrong orientation, absent essential component, poor masonry, wrong materials identified as architectural defects; mystical defects discussed separately | R1 PDF 342–343 / printed 349–350 | Separate building condition and traditional flags |
| H04 | Liveability | Sanitation, ventilation, lighting and practical comfort identified in concluding remarks | R1 PDF 345 / printed 352 | Independent practical property assessment |
| S01 | Directional symbolism | Dikpala table: E Indra, SE Agni, S Yama, SW Nirriti, W Varuna, NW Vayu, N Kubera, NE Isana | R2 PDF 342 / printed 337 | Cultural reference only; no automatic room mapping or score |
| S02 | Directional variants | Gobhila's early directional deity assignments differ from later Dikpala table (e.g. SE Vayu, N Soma) | R3 PDF 49 / printed 32; R2 PDF 342 / printed 337 | Preserve distinct historical variants |
| R01 | Remedies | Rituals and auspicious ornamentation occur in the sources, but the inspected passages do not establish quantified neutralization of a specific modern residential layout defect | R1 PDF 342–343 / printed 349–350; R3 PDF 46–50 / printed 29–33 | No automatic score restoration; no unsafe or discriminatory ritual prescriptions |

### Model design (proposed, not source claims)
Input layers: surveyed plot polygon; building footprint by floor; true-north bearing and uncertainty; door facing and coordinates; room polygons; stove, sink, beds, stairs, toilets, water infrastructure and service zones; slope/drainage; obstructions; structural and moisture observations. Unknown is distinct from absent, and not applicable is distinct from unknown. No room-specific ideal direction is assumed without text verification.

Rule object: rule_id, source_reference, PDF_page, printed_page, cited_original_text, reviewed_translation, school, building_type, feature, predicate, exceptions, traditional_association, explicit_severity, evidence_status, conflicting_rule_ids, remediation_source, applicable_weight, review_status.

Evaluation: (1) scope and property type; (2) determine surveyed orientation and uncertainty; (3) overlay the selected grid; (4) test conditions using actual door positions and room geometry; (5) reconcile only within the relevant school and context, retaining disputed rules; (6) score verified applicable groups, with related rules grouped to avoid double-counting; (7) output separately source-backed traditional associations and real-world property risks.

Scoring framework: normalized feature weights w_i (sum = 1 among applicable feature groups), alignment ratings a_i in [0,1]. For known group set K, lower bound L = 100 * sum_K(w_i*a_i), upper bound U = L + 100 * sum_unknown(w_i). Coverage C = 100 * sum_K(w_i). A point score, if appropriate, is 100 * sum_K(w_i*a_i)/sum_K(w_i). Withhold score if evidence coverage is insufficient. Exact weights, rating scales, threshold and overrides are unassigned until the source extraction is complete. Distinguish source confidence from property measurement confidence. Do not infer empirical wealth, career, disease or family outcome probabilities from alignment scores.

Candidate weight methodology: evidence of residential applicability, textual emphasis (explicit importance, rule strength, repetition of independent sources rather than duplicated quotations), and explicit consequence language. Separate source confidence from weights. Document disagreements; compare sensitivity across alternative weight schemes; no fabricated training data or ML claims.

Output: Vastu compatibility score or range, evidence coverage, traditional wealth/career and health/harmony associations only where supported, top 3 source-supported deviations, remedies classified as source-supported cultural practice, physical improvement, or unverified. Building safety, local code and normal home inspection remain independent and take priority. Never advise removing load-bearing elements, blocking exits, tasting soil or using discriminatory historical caste rules. No final buyer's guide yet.

### Remaining research gates
1. Verify every page including front matter, diagrams, tables, Sanskrit anthology, errata and blank scans. Record section, page meaning, relevant rules or reason not applicable; reconcile source/page references.
2. Compare the original verses, source terminology and translations; map all residential room, entrance, plot, water and stair rules. Resolve or retain conflicting variants, review modern applicability and source confidence.
3. Review actual remediation evidence and restrictions. No presumed neutralization.
4. Complete and test feature weights, scoring coverage and sensitivity; test synthetic floor plans for direction, boundaries, missing data and conflicts before any buyer-facing use.

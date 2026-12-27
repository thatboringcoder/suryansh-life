# RideSure: A Vision-First Multimodal Framework for Explainable Two-Wheeler Defect Detection and Rider-Guided Inspection

**Working paper and progress record · 27 December 2026**  
Research prototype for motorcycles and scooters. This is a proposed title and a living draft. It has not been peer reviewed.

## Research question

Can a rider's description help them capture a more useful photograph without making a visual classifier more likely to agree with an unsupported claim?

Imagine two people submitting the same tyre photograph. One reports a split in the sidewall. The other says the tyre looks fine. RideSure should give both people the same visual score. It can use their different concerns to suggest what to photograph next. A general defect flag cannot establish that a particular split exists.

## Abstract

We studied tyre image classification, symptom routing and historical inspection outcomes as separate tasks, then combined their useful parts in a phone-accessible prototype. A frozen ConvNeXt-Tiny image encoder with a classifier trained on combined distortions reached 96.0% accuracy on 253 clean internal test photographs. On 1,812 screened external photographs, accuracy fell to 77.0%. The model missed 384 of 995 labelled defects. These mixed-vehicle datasets do not establish performance on motorcycles and scooters.

A separate analysis of British inspection histories found that improving overall component ranking could displace brake failures. The public prototype therefore retains a single visual classifier, optional rule-based photo guidance and descriptive vehicle history. The research contribution to evaluate is the separation of a rider's claim from visual evidence. Evidence that this improves real-world inspection is still pending.

## How the prototype works

1. A rider can start with a tyre close-up or optionally enter a concern and the make and model. No description is required.
2. A separate guidance step uses component words to suggest a camera view. For a known make and model, it can retrieve aggregate Great Britain inspection counts. These are neither manufacturer specifications nor an individual vehicle's record.
3. The photo service checks size and brightness. It asks for a retake if either check fails. Otherwise the image alone goes to the study 005 classifier. A score of 0.50 or above triggers a flag. This threshold does not measure severity or safety.
4. The report distinguishes the rider's description, capture guidance, historical context and image result. It cannot attribute a flag to a particular defect, highlight a damaged area, measure tyre pressure or inspect other components visually.
5. Visitors can save their report. The service does not save submissions or retrain on them. The separate workshop study requires consent and independent verification.

“Explainable” in the proposed title refers to showing the source and limitations of each statement. Pixel-level explanations and reliable defect localization remain open research problems.

## Research timeline

| Study | What we learned | Decision |
|---|---|---|
| 001 · Baseline | A small convolutional network missed 11 of 129 defects in clean images and all 129 in darkened images. | Test realistic capture problems. |
| 002 · Augmentation | Training with distortions reduced blur misses from 103 to 12 but increased clean misses to 24. | Track regressions alongside improvements. |
| 003 · Deferral | Score-based rejection left seven missed views while deferring 814 of 1,265 views. Five views of one image are correlated. | Report deferrals separately and collect actual retakes. |
| 004 · Transfer learning | ConvNeXt-Tiny averaged 93.5% accuracy over five internal conditions. Combined distortions still caused 36 misses. | Evaluate a different image collection. |
| 005 · External validation | Combined training reduced misses on external originals from 414 to 384 and false alarms from 35 to 32. On stressed external photos the model made 195 more false alarms than its predecessor. | Use 005 for the research demo and disclose its limits. |
| 006 · Chatbot pilot | RideSure, ChatGPT and Gemini each classified 20 of 20 selected photos correctly. Model versions were not recorded. | No demonstrated advantage or equivalence. |
| 007 · Larger comparison | A proposed 100-image stress test was not completed. | Keep it out of reported results. |
| 008 · Inspection ranking | After screening 1,910,884 GB inspections, we evaluated 37,772 held-out vehicles. XGBoost put 4,726 of 6,400 failure labels in the first two positions, versus 4,718 for make/model history. The uncertainty interval included zero. | Keep the full checklist. |
| 009 · Rider reports | On 40 synthetic reports the hybrid selected the intended first topic 23 times, rules 21 and Qwen alone 15. The hybrid missed all nine specific topics expressed indirectly. | Use language cautiously for guidance. |
| 010 · Prior findings | On 29,403 returning vehicles, prior advisories and minor findings increased top-two coverage from 56.04% to 56.78% across eight systems. The first two slots included 140 fewer brake findings. | Inspect component-level trade-offs. |
| 011 · Dangerous findings | Reserving a brake slot and predicting the second system covered 1,074 of 1,796 dangerous labels versus 1,059 for fixed brakes and tyres. The difference was +0.84 percentage points, with a 95% interval from −0.11 to +1.78. It displaced 32 tyre findings. | Reject the ranking for deployment. |
| 012 · Guided inspection | Separate requests for guidance and image scoring produced identical scores for one repeated image across four descriptions. | Engineering check only. Test capture quality with riders next. |

The inspection studies predict recorded outcomes. They do not detect visible damage. Study 011 reused the study 010 evaluation vehicles. Those results are exploratory. Earlier experiments also included an offline recall lookup for selected Indian models. The public demo does not check recall eligibility.

## What would count as progress?

**First, verify the photographs.** Partner with independent workshops, obtain permission and collect ordinary and defective examples. Keep the first photo, an independent retake and the mechanic's observation and verification method. Record whether the finding is visible from that view. Group all photos of one vehicle together and reserve entire workshops for evaluation.

**Then test two different questions.** On identical photographs, compare absent, accurate, incorrect and ambiguous statements to measure unsupported agreement. Separately, randomize visits to standard or guided capture instructions. Have independent reviewers assess first-photo usability without seeing which instructions the rider received. A fixed-image test alone cannot show whether guidance improves photographs.

**Report errors openly.** Count missed visible defects, false flags, retakes and unsupported confirmations by component and workshop. Set the sample size and acceptance criteria before testing. A larger comparison with general-purpose assistants should use identical images, recorded versions and the same answer options. No mechanic-verified field results are available yet.

## Data and attribution

- [TyreNet v1](https://doi.org/10.17632/32b5vfj6tc.1) by Vamsi Sravanth Mahendrada and Murali Parameswaran, 2024.
- [Digital images of defective and good condition tyres v1](https://doi.org/10.17632/bn7ch8tvyp.1) by Pathmanaban P, Abishek C, Kousik Muthayala Sai, Karthick S and Aakash S, 2023.
- Both image collections use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Experiments included resizing, dimming, blurring, downsampling and compression.
- [DVSA anonymised MOT tests and results](https://www.data.gov.uk/dataset/c63fca52-ae4c-4b75-bab5-8b4735e1a4c9/anonymised-mot-tests-and-results). Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). We filtered and aggregated 2023–24 records. They do not establish failure rates for India.

[Try the RideSure research demo](https://suryansh.life/showcase/ridesure/)

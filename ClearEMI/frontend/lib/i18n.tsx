"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'hi' | 'te';

interface Translations {
  [key: string]: {
    en: string;
    hi: string;
    te: string;
  };
}

const translations: Translations = {
  // Navbar
  nav01Dashboard: { en: '01 DASHBOARD', hi: '01 डैशबोर्ड', te: '01 డ్యాష్‌బోర్డ్' },
  nav02Stages: { en: '02 STAGES', hi: '02 चरण', te: '02 దశలు' },
  nav03Technologies: { en: '03 TECHNOLOGIES', hi: '03 तकनीक', te: '03 సాంకేతికత' },
  nav04Faq: { en: '04 FAQ', hi: '04 प्रश्न', te: '04 ప్రశ్నలు' },
  nav02HowItWorks: { en: '02 STAGES', hi: '02 चरण', te: '02 దశలు' },
  nav03Features: { en: '03 TECHNOLOGIES', hi: '03 तकनीक', te: '03 సాంకేతికత' },
  letsGetStarted: { en: "Let's Get Started", hi: 'शुरू करें', te: 'ప్రారంభిద్దాం' },
  openDashboard: { en: 'Open Dashboard', hi: 'डैशबोर्ड खोलें', te: 'డ్యాష్‌బోర్డ్ తెరవండి' },

  // Stage 01 - 03 Cards
  stagesEyebrow: { en: '[ DEFENSE STAGES ] // STRUCTURED RESOLUTION', hi: '[ रक्षा चरण ] // संरचित समाधान', te: '[ రక్షణ దశలు ] // క్రమబద్ధమైన పరిష్కారం' },
  stagesHeading: { en: 'Three stages from dispute to refund.', hi: 'विवाद से रिफंड तक तीन चरण।', te: 'వివాదం నుండి రీఫండ్ వరకు మూడు దశలు.' },
  stage01Tag: { en: 'STAGE 01 · STATEMENT & HIDDEN FEE AUDIT', hi: 'चरण 01 · विवरण और छिपा शुल्क ऑडिट', te: 'దశ 01 · స్టేట్‌మెంట్ & దాచిన ఫీజు ఆడిట్' },
  stage01Title: { en: 'Audit PDF, CSV & Bank SMS', hi: 'पीडीएफ, सीएसवी और बैंक एसएमएस ऑडिट करें', te: 'PDF, CSV & బ్యాంక్ SMS ఆడిట్ చేయండి' },
  stage01Desc: { en: 'Upload PDF, CSV, or bank SMS; deterministic rule engine detects excess interest, bounce charges, and unauthorized auto-debits with refundable ₹ calculation.', hi: 'पीडीएफ, सीएसवी या बैंक एसएमएस अपलोड करें; नियम इंजन रिफंड ₹ गणना के साथ अतिरिक्त ब्याज और बाउंस शुल्क का पता लगाता है।', te: 'PDF, CSV లేదా బ్యాంక్ SMS అప్‌లోడ్ చేయండి; నియమ ఇంజిన్ అదనపు వడ్డీ మరియు బౌన్స్ ఛార్జీలను ₹ రీఫండ్‌తో గుర్తిస్తుంది.' },
  stage02Tag: { en: 'STAGE 02 · CLOSED LOAN & NOC SHIELD', hi: 'चरण 02 · बंद लोन और एनओसी कवच', te: 'దశ 02 · క్లోజ్డ్ లోన్ & NOC షీల్డ్' },
  stage02Title: { en: 'Recover Missing NOCs & Fix CIBIL', hi: 'लापता एनओसी प्राप्त करें और सिबिल सुधारें', te: 'రాని NOCలను పొందండి & CIBIL సరిచేయండి' },
  stage02Desc: { en: 'Audit old or parent loans for missing No Dues Certificates (NOC), post-closure CIBIL errors, and generate instant Request Documents & Authorisation Letters.', hi: 'लापता एनओसी और पोस्ट-क्लोजर सिबिल त्रुटियों के लिए पुराने लोन का ऑडिट करें और तुरंत दस्तावेज़ अनुरोध व प्राधिकरण पत्र बनाएं।', te: 'పాత లేదా తల్లిదండ్రుల లోన్‌లలో రాని NOCలు, CIBIL లోపాలను ఆడిట్ చేయండి మరియు వెంటనే అధికార పత్రాలను రూపొందించండి.' },
  stage03Tag: { en: 'STAGE 03 · 4-LEVEL RBI ESCALATION & FRAUD DEFENSE', hi: 'चरण 03 · 4-स्तरीय आरबीआई एस्केलेशन और धोखाधड़ी रक्षा', te: 'దశ 03 · 4-స్థాయి RBI ఎస్కలేషన్ & ఫ్రాడ్ రక్షణ' },
  stage03Title: { en: 'Block Scams & Escalate to Ombudsman', hi: 'घोटाले रोकें और लोकपाल तक शिकायत भेजें', te: 'స్కామ్‌లను ఆపండి & అంబుడ్స్‌మన్‌కు ఫిర్యాదు చేయండి' },
  stage03Desc: { en: 'Scan loan apps/phishing links for scam risk, export tamper-evident PDF Evidence Packs, and escalate from Customer Care → GRO → PNO → RBI Ombudsman.', hi: 'धोखाधड़ी जोखिम के लिए लोन ऐप/फ़िशिंग लिंक स्कैन करें, पीडीएफ साक्ष्य पैक निर्यात करें और कस्टमर केयर → जीआरओ → पीएनओ → आरबीआई लोकपाल तक जाएं।', te: 'స్కామ్ ప్రమాదం కోసం లోన్ యాప్/ఫిషింగ్ లింక్‌లను స్కాన్ చేయండి, PDF ఎవిడెన్స్ ప్యాక్‌లను ఎగుమతి చేయండి మరియు RBI అంబుడ్స్‌మన్ వరకు వెళ్ళండి.' },

  // /app/new StartGuide & Upload
  newEyebrow: { en: 'A few questions · then a practical plan', hi: 'कुछ सवाल · फिर एक व्यावहारिक योजना', te: 'కొన్ని ప్రశ్నలు · ఆపై ఆచరణాత్మక ప్రణాళిక' },
  newWhatHappened: { en: 'What happened?', hi: 'क्या हुआ?', te: 'ఏం జరిగింది?' },
  newSubtitle: { en: 'Choose the closest match. Your answers stay in this page and help select next steps. Guidance is general; check the official source for your situation.', hi: 'सबसे नज़दीकी विकल्प चुनें। आपके उत्तर इसी पेज पर रहते हैं और अगले कदम तय करने में मदद करते हैं।', te: 'దగ్గరి సరిపోలికను ఎంచుకోండి. మీ సమాధానాలు ఈ పేజీలోనే ఉంటాయి మరియు తదుపరి దశలను ఎంచుకోవడానికి సహాయపడతాయి.' },
  caseBouncedTitle: { en: 'My EMI bounced', hi: 'मेरी EMI बाउंस हुई', te: 'నా EMI బౌన్స్ అయింది' },
  caseBouncedDetail: { en: 'A payment failed or a return fee appeared.', hi: 'भुगतान विफल हुआ या रिटर्न शुल्क लगा।', te: 'చెల్లింపు విఫలమైంది లేదా రిటర్న్ ఫీజు కనిపించింది.' },
  caseExtraTitle: { en: 'They charged me extra', hi: 'मुझसे अतिरिक्त शुल्क लिया', te: 'నాకు అదనపు ఛార్జీ వేశారు' },
  caseExtraDetail: { en: 'A fee or debit does not match what you expected.', hi: 'कोई शुल्क या डेबिट आपकी अपेक्षा से मेल नहीं खाता।', te: 'ఒక ఫీజు లేదా డెబిట్ మీరు ఆశించిన దానికి సరిపోలడం లేదు.' },
  caseScamTitle: { en: 'I paid a scammer', hi: 'मैंने धोखेबाज़ को पैसे दिए', te: 'నేను మోసగాడికి డబ్బు చెల్లించాను' },
  caseScamDetail: { en: 'You sent money or shared payment details.', hi: 'आपने पैसे भेजे या भुगतान विवरण साझा किया।', te: 'మీరు డబ్బు పంపారు లేదా చెల్లింపు వివరాలు షేర్ చేశారు.' },
  caseThreatTitle: { en: 'Someone is threatening me', hi: 'कोई मुझे धमका रहा है', te: 'ఎవరో నన్ను బెదిరిస్తున్నారు' },
  caseThreatDetail: { en: 'A caller or collector is frightening or pressuring you.', hi: 'कोई कॉलर या रिकवरी एजेंट आपको डरा रहा है।', te: 'ఒక కాలర్ లేదా కలెక్టర్ మిమ్మల్ని భయపెడుతున్నారు లేదా ఒత్తిడి చేస్తున్నారు.' },
  whoIsTakingMoneyTitle: {
    en: 'Who is taking money from my account?',
    hi: 'मेरे खाते से पैसे कौन काट रहा है?',
    te: 'నా ఖాతా నుండి డబ్బు ఎవరు తీసుకుంటున్నారు?',
  },
  whoIsTakingMoneyDetail: {
    en: 'Inspect recurring debits, see who charged bounce fees, and follow a no-visit plan.',
    hi: 'आवर्ती डेबिट देखें, जानें कि बाउंस शुल्क किसने लगाया, और बिना बैंक जाए समाधान पाएं।',
    te: 'పునరావృత డెబిట్‌లను తనిఖీ చేయండి, బౌన్స్ ఫీజులు ఎవరు వేశారో చూడండి మరియు బ్యాంకుకు వెళ్లకుండానే పరిష్కారం పొందండి.',
  },
  navDebits: { en: 'Recurring Debits', hi: 'आवर्ती डेबिट', te: 'పునరావృత డెబిట్‌లు' },
  ansYes: { en: 'Yes', hi: 'हाँ', te: 'అవును' },
  ansNoNotSure: { en: 'No / not sure', hi: 'नहीं / पक्का नहीं', te: 'కాదు / ఖచ్చితంగా తెలియదు' },
  ansYesRightNow: { en: 'Yes, right now', hi: 'हाँ, अभी', te: 'అవును, ఇప్పుడే' },
  ansNo: { en: 'No', hi: 'नहीं', te: 'కాదు' },
  ansFee: { en: 'Fee', hi: 'शुल्क', te: 'ఫీజు' },
  ansEmiDebit: { en: 'EMI debit', hi: 'EMI डेबिट', te: 'EMI డెబిట్' },
  ansNotSure: { en: 'Not sure', hi: 'पक्का नहीं', te: 'ఖచ్చితంగా తెలియదు' },
  ansNotYet: { en: 'Not yet', hi: 'अभी नहीं', te: 'ఇంకా లేదు' },
  chooseDiffSituation: { en: '← Choose a different situation', hi: '← दूसरी स्थिति चुनें', te: '← వేరే పరిస్థితిని ఎంచుకోండి' },
  helperModeLabel: { en: 'Same-device helper mode · Guided voice & text support', hi: 'एक ही डिवाइस पर सहायक मोड · आवाज़ और टेक्स्ट सहायता', te: 'అదే పరికరంలో సహాయక మోడ్ · వాయిస్ & టెక్స్ట్ మద్దతు' },
  readBackLabel: { en: 'Read-back card', hi: 'रीड-बैक कार्ड', te: 'రీడ్-బ్యాక్ కార్డ్' },
  reviewHeard: { en: 'Review what I heard', hi: 'मैंने जो सुना उसकी समीक्षा करें', te: 'నేను విన్నదానిని సమీక్షించండి' },
  yourOrderedPlan: { en: 'Your ordered plan', hi: 'आपकी क्रमबद्ध योजना', te: 'మీ క్రమబద్ధమైన ప్రణాళిక' },
  startOver: { en: 'Start over', hi: 'फिर से शुरू करें', te: 'మళ్ళీ ప్రారంభించండి' },
  markStepDone: { en: 'Mark step done', hi: 'चरण पूरा चिह्नित करें', te: 'దశ పూర్తయినట్లు గుర్తించండి' },
  markedDone: { en: 'Marked done', hi: 'पूरा हुआ', te: 'పూర్తయింది' },
  reviewStatementBtn: { en: 'Review a statement', hi: 'विवरण की समीक्षा करें', te: 'స్టేట్‌మెంట్‌ను సమీక్షించండి' },
  openStatementReview: { en: 'Open statement review', hi: 'विवरण समीक्षा खोलें', te: 'స్టేట్‌మెంట్ సమీక్షను తెరవండి' },
  newAuditUploadTitle: { en: 'New EMI Audit & Upload', hi: 'नया ईएमआई ऑडिट और अपलोड', te: 'కొత్త EMI ఆడిట్ & అప్‌లోడ్' },
  newAuditUploadSub: { en: 'Upload bank statements (PDF/CSV) or paste SMS alerts for rules-based audit and review.', hi: 'नियम-आधारित ऑडिट और समीक्षा के लिए बैंक विवरण (PDF/CSV) अपलोड करें या SMS पेस्ट करें।', te: 'నియమ-ఆధారిత ఆడిట్ కోసం బ్యాంక్ స్టేట్‌మెంట్లు (PDF/CSV) అప్‌లోడ్ చేయండి లేదా SMS పేస్ట్ చేయండి.' },

  // Hero
  heroEyebrow: {
    en: '[ INDEPENDENT CONSUMER DEFENSE · RB-IOS 2026 ]',
    hi: '[ स्वतंत्र उपभोक्ता रक्षा · RB-IOS 2026 ]',
    te: '[ స్వతంత్ర వినియోగదారు రక్షణ · RB-IOS 2026 ]',
  },
  heroHeadlineLine1: {
    en: 'PROVE THE WRONGFUL',
    hi: 'गलत ईएमआई शुल्क',
    te: 'తప్పుడు EMI ఛార్జీని',
  },
  heroHeadlineLine2: {
    en: 'EMI CHARGE.',
    hi: 'साबित करें।',
    te: 'నిరూపించండి.',
  },
  heroHeadlineLine3: {
    en: 'CLAIM YOUR REFUND.',
    hi: 'रिफंड पाएं।',
    te: 'రీఫండ్ పొందండి.',
  },
  heroLeadSerif: {
    en: 'Audit bank statements in seconds, uncover hidden bounce fees & foreclosure traps, and escalate with RBI-ready evidence packs.',
    hi: 'सेकंडों में बैंक विवरण का ऑडिट करें, छिपे हुए बाउंस शुल्क का पता लगाएं और आरबीआई-तैयार साक्ष्य पैक के साथ शिकायत दर्ज करें।',
    te: 'క్షణాల్లో బ్యాంక్ స్టేట్‌మెంట్‌లను ఆడిట్ చేయండి, దాగి ఉన్న బౌన్స్ ఫీజులను గుర్తించండి మరియు RBI-సిద్ధమైన ఎవిడెన్స్ ప్యాక్‌లతో ఫిర్యాదు చేయండి.',
  },

  // Overview & Metrics (Ivory)
  overviewEyebrow: { en: '[ OVERVIEW ]', hi: '[ अवलोकन ]', te: '[ అవలోకనం ]' },
  overviewSerifSummary: {
    en: 'Deterministic rule-based auditing built for Indian borrowers—turning messy PDFs and recovery SMS into undeniable proof.',
    hi: 'भारतीय उधारकर्ताओं के लिए निर्मित सटीक नियम-आधारित ऑडिटिंग—अव्यवस्थित पीडीएफ और एसएमएस को ठोस सबूत में बदलना।',
    te: 'భారతీయ రుణగ్రహీతల కోసం నిర్మించిన ఖచ్చితమైన ఆడిటింగ్—సంక్లిష్టమైన PDFలు మరియు SMSలను బలమైన ఆధారాలుగా మారుస్తుంది.',
  },
  overviewCoralCallout: {
    en: 'Zero black-box guesswork. Every rupee calculated with GST & RBI Master Direction citations.',
    hi: 'कोई ब्लैक-बॉक्स अनुमान नहीं। जीएसटी और आरबीआई निर्देशों के साथ हर रुपये की सटीक गणना।',
    te: 'అస్పష్టత లేదు. GST మరియు RBI నిబంధనలతో ప్రతి రూపాయి ఖచ్చితంగా లెక్కించబడుతుంది.',
  },
  stat1Label: { en: 'RBI Escalation Matrix', hi: 'आरबीआई एस्केलेशन स्तर', te: 'RBI ఎస్కలేషన్ స్థాయిలు' },
  stat2Label: { en: 'In-Memory Privacy', hi: 'इन-मेमोरी गोपनीयता', te: 'ఇన్-మెమరీ గోప్యత' },
  stat3Label: { en: 'Regional Languages', hi: 'क्षेत्रीय भाषाएं', te: 'ప్రాంతీయ భాషలు' },
  stat4Label: { en: 'Instant Statement Audit', hi: 'त्वरित विवरण ऑडिट', te: 'తక్షణ స్టేట్‌మెంట్ ఆడిట్' },

  // Dark Manifesto & Get Started Selector
  manifestoEyebrow: {
    en: '[ GET STARTED ] // CHOOSE YOUR CONSUMER DEFENSE PATH',
    hi: '[ शुरू करें ] // अपना उपभोक्ता रक्षा मार्ग चुनें',
    te: '[ ప్రారంభించండి ] // మీ రక్షణ మార్గాన్ని ఎంచుకోండి',
  },
  manifestoTitle: {
    en: 'Select the dispute you are facing.',
    hi: 'उस विवाद का चयन करें जिसका आप सामना कर रहे हैं।',
    te: 'మీరు ఎదుర్కొంటున్న సమస్యను ఎంచుకోండి.',
  },
  path1Title: { en: 'Wrongful EMI / Hidden Fee Audit', hi: 'गलत ईएमआई / छिपा शुल्क ऑडिट', te: 'తప్పుడు EMI / దాచిన ఫీజు ఆడిట్' },
  path1Desc: {
    en: 'Upload PDF/CSV statements or SMS to detect bounce charges despite sufficient balance and calculate exact GST refunds.',
    hi: 'पर्याप्त शेष राशि के बावजूद बाउंस शुल्क का पता लगाने और सटीक जीएसटी रिफंड की गणना करने के लिए पीडीएफ/सीएसवी अपलोड करें।',
    te: 'తగినంత బ్యాలెన్స్ ఉన్నా విధించిన బౌన్స్ ఛార్జీలను గుర్తించడానికి PDF/CSV లేదా SMS అప్‌లోడ్ చేయండి.',
  },
  path2Title: { en: 'Closed Loan NOC & Foreclosure Dispute', hi: 'बंद लोन एनओसी और फोरक्लोज़र विवाद', te: 'క్లోజ్డ్ లోన్ NOC & ఫోర్‌క్లోజర్ వివాదం' },
  path2Desc: {
    en: 'Audit closed loans, generate GRO authorisation letters, request missing NOCs, and enforce CIBIL status updates.',
    hi: 'बंद लोन का ऑडिट करें, जीआरओ प्राधिकरण पत्र बनाएं, लापता एनओसी का अनुरोध करें और सिबिल अपडेट सुनिश्चित करें।',
    te: 'క్లోజ్డ్ లోన్‌లను ఆడిట్ చేయండి, GRO అధికార పత్రాలు రూపొందించండి మరియు రాని NOCలను పొందండి.',
  },
  path3Title: { en: 'Loan App / Phishing Scam Check', hi: 'लोन ऐप / फ़िशिंग घोटाला जांच', te: 'లోన్ యాప్ / ఫిషింగ్ స్కామ్ తనిఖీ' },
  path3Desc: {
    en: 'Inspect suspicious recovery SMS, payment links, or screenshots before paying a single rupee.',
    hi: 'एक भी रुपया देने से पहले संदिग्ध रिकवरी एसएमएस, भुगतान लिंक या स्क्रीनशॉट की जांच करें।',
    te: 'ఒక్క రూపాయి కూడా చెల్లించే ముందు అనుమానాస్పద రికవరీ SMS, లింక్‌లు లేదా స్క్రీన్‌షాట్‌లను తనిఖీ చేయండి.',
  },

  // Workflow & Value Stack
  workflowEyebrow: { en: '[ WORKFLOW ]', hi: '[ कार्यप्रणाली ]', te: '[ వర్క్‌ఫ్లో ]' },
  workflowHeading: { en: 'Four deterministic steps to resolution.', hi: 'समाधान के लिए चार सटीक चरण।', te: 'పరిష్కారం కోసం నాలుగు ఖచ్చితమైన దశలు.' },
  whatYouGetEyebrow: { en: '[ WHAT YOU GET ]', hi: '[ आपको क्या मिलता है ]', te: '[ మీకు లభించేవి ]' },

  // Technologies & Features & FAQ
  techEyebrow: { en: '[ TECHNOLOGIES ] // DETERMINISTIC DEFENSE STACK', hi: '[ तकनीक ] // रक्षा स्टैक', te: '[ సాంకేతికత ] // డిఫెన్స్ స్టాక్' },
  featuresEyebrow: { en: '[ FEATURES ] // COMPLETE TOOLKIT (01 — 08)', hi: '[ विशेषताएं ] // संपूर्ण टूलकिट (01 — 08)', te: '[ ఫీచర్లు ] // పూర్తి టూల్‌కిట్ (01 — 08)' },
  featuresHeading: { en: 'Every defense instrument you need.', hi: 'हर रक्षा उपकरण जिसकी आपको आवश्यकता है।', te: 'మీకు అవసరమైన ప్రతి రక్షణ సాధనం.' },
  faqEyebrow: { en: '[ QUESTIONS ]', hi: '[ प्रश्न ]', te: '[ ప్రశ్నలు ]' },
  faqHeading: { en: 'Clear answers before you act.', hi: 'कार्रवाई करने से पहले स्पष्ट उत्तर।', te: 'చర్య తీసుకునే ముందు స్పష్టమైన సమాధానాలు.' },

  // Footer
  footerStatementStart: {
    en: 'Loans end. Hidden charges and unfair harassment',
    hi: 'लोन समाप्त हो जाते हैं। छिपे हुए शुल्क और अनुचित उत्पीड़न',
    te: 'లోన్లు ముగుస్తాయి. దాచిన ఛార్జీలు మరియు అన్యాయమైన వేధింపులు',
  },
  footerStatementCoral: {
    en: 'should not.',
    hi: 'नहीं होने चाहिए।',
    te: 'కొనసాగకూడదు.',
  },

  // /app Sidebar & Dashboard
  navDashboardAudit: { en: 'Dashboard & Audit', hi: 'डैशबोर्ड और ऑडिट', te: 'డ్యాష్‌బోర్డ్ & ఆడిట్' },
  navClosedLoan: { en: 'Closed Loan Audit', hi: 'बंद लोन ऑडिट', te: 'క్లోజ్డ్ లోన్ ఆడిట్' },
  navFraudShield: { en: 'Fraud & Phishing Shield', hi: 'धोखाधड़ी और फ़िशिंग कवच', te: 'ఫ్రాడ్ & ఫిషింగ్ షీల్డ్' },
  navNewAudit: { en: 'New Statement Audit', hi: 'नया विवरण ऑडिट', te: 'కొత్త స్టేట్‌మెంట్ ఆడిట్' },
  navHistory: { en: 'Audit History', hi: 'ऑडिट इतिहास', te: 'ఆడిట్ చరిత్ర' },
  navAccountBlocked: { en: 'Account Blocked / Closed', hi: 'खाता ब्लॉक / बंद', te: 'ఖాతా బ్లాక్ / క్లోజ్డ్' },
  accountBlockedTitle: {
    en: 'My Account Is Blocked or Closed',
    hi: 'मेरा खाता ब्लॉक या बंद है',
    te: 'నా ఖాతా బ్లాక్ లేదా క్లోజ్ చేయబడింది',
  },
  accountBlockedSubtitle: {
    en: 'Identify the regulated issuer, verify RBI Ombudsman eligibility, and generate a ready-to-send grievance email.',
    hi: 'विनियमित जारीकर्ता की पहचान करें, आरबीआई लोकपाल पात्रता जांचें और भेजने के लिए तैयार शिकायत ईमेल बनाएं।',
    te: 'నియంత్రిత జారీదారుని గుర్తించండి, RBI అంబుడ్స్‌మన్ అర్హతను తనిఖీ చేయండి మరియు ఫిర్యాదు ఇమెయిల్‌ను సిద్ధం చేయండి.',
  },
  searchAppPlaceholder: {
    en: 'Search app or wallet (e.g., Freecharge, Paytm, PhonePe, slice)...',
    hi: 'ऐप या वॉलेट खोजें (जैसे Freecharge, Paytm, PhonePe, slice)...',
    te: 'యాప్ లేదా వాలెట్‌ను శోధించండి (ఉదా. Freecharge, Paytm, PhonePe, slice)...',
  },
  unknownAppChip: {
    en: 'App not listed / Unknown entity',
    hi: 'ऐप सूचीबद्ध नहीं / अज्ञात संस्था',
    te: 'యాప్ జాబితాలో లేదు / తెలియని సంస్థ',
  },
  applicant18Plus: { en: 'Applicant is 18 or older', hi: 'आवेदक 18 वर्ष या अधिक का है', te: 'దరఖాస్తుదారు 18 ఏళ్లు లేదా అంతకంటే ఎక్కువ' },
  applicantUnder18: { en: 'Applicant is Under 18 (Minor)', hi: 'आवेदक 18 वर्ष से कम (नाबालिग) है', te: 'దరఖాస్తుదారు 18 ఏళ్ల లోపు (మైనర్)' },
  exitToLanding: { en: 'Back to Landing', hi: 'मुख्य पृष्ठ पर जाएं', te: 'హోమ్ పేజీకి వెళ్ళండి' },
  safetyShield: { en: 'Safety Shield', hi: 'सुरक्षा कवच', te: 'సేఫ్టీ షీల్డ్' },
  aiShieldActive: { en: 'ClearEMI Shield Active', hi: 'क्लियरईएमआई शील्ड सक्रिय', te: 'ClearEMI షీల్డ్ యాక్టివ్' },
  aiShieldDesc: {
    en: 'Deterministic bank statement audit & RBI grievance generation.',
    hi: 'सटीक बैंक विवरण ऑडिट और आरबीआई शिकायत निर्माण।',
    te: 'ఖచ్చితమైన బ్యాంక్ స్టేట్‌మెంట్ ఆడిట్ & RBI ఫిర్యాదు తయారీ.',
  },
  dashboardTitle: { en: 'Consumer Defense Command Center', hi: 'उपभोक्ता रक्षा कमांड सेंटर', te: 'వినియోగదారు రక్షణ కమాండ్ సెంటర్' },
  dashboardSubtitle: {
    en: 'Monitor refundable charges, active disputes, evidence scores, and launch any audit tool.',
    hi: 'रिफंड योग्य शुल्क, सक्रिय विवाद, साक्ष्य स्कोर की निगरानी करें और कोई भी ऑडिट टूल लॉन्च करें।',
    te: 'రీఫండ్ మొత్తాలు, యాక్టివ్ వివాదాలు, సాక్ష్య స్కోర్‌లను పర్యవేక్షించండి మరియు ఆడిట్ టూల్స్‌ను ప్రారంభించండి.',
  },
  kpiTotalRefundable: { en: 'Total Refundable', hi: 'कुल रिफंड योग्य', te: 'మొత్తం రీఫండ్' },
  kpiActiveDisputes: { en: 'Active Disputes', hi: 'सक्रिय विवाद', te: 'యాక్టివ్ వివాదాలు' },
  kpiAvgScore: { en: 'Avg Evidence Score', hi: 'औसत साक्ष्य स्कोर', te: 'సగటు సాక్ష్య స్కోర్' },
  kpiScamsBlocked: { en: 'Scam Alerts Blocked', hi: 'घोटाला अलर्ट अवरुद्ध', te: 'ఆపిన స్కామ్ అలర్ట్‌లు' },
  recentAuditsTitle: { en: 'Recent Statement Audits', hi: 'हाल के विवरण ऑडिट', te: 'ఇటీవలి స్టేట్‌మెంట్ ఆడిట్‌లు' },
  viewCase: { en: 'View Case', hi: 'केस देखें', te: 'కేసు చూడండి' },
  historyTitle: { en: 'Audit & Ticket History', hi: 'ऑडिट और टिकट इतिहास', te: 'ఆడిట్ & టికెట్ చరిత్ర' },
  historySubtitle: {
    en: 'All past audits and dispute resolutions performed securely in-memory.',
    hi: 'सभी पिछले ऑडिट और विवाद समाधान सुरक्षित रूप से इन-मेमोरी किए गए।',
    te: 'గత ఆడిట్‌లు మరియు వివాద పరిష్కారాలన్నీ సురక్షితంగా ఇన్-మెమరీలో నిర్వహించబడ్డాయి.',
  },
  viewAudit: { en: 'View Audit', hi: 'ऑडिट देखें', te: 'ఆడిట్ చూడండి' },
  closedLoanTitle: { en: 'Closed Loan & NOC Audit Suite', hi: 'बंद लोन और एनओसी ऑडिट सूट', te: 'క్లోజ్డ్ లోన్ & NOC ఆడిట్ సూట్' },
  closedLoanSubtitle: {
    en: 'Audit closed loans, retrieve missing NOCs, generate authorisation letters, and enforce compliance.',
    hi: 'बंद लोन का ऑडिट करें, लापता एनओसी प्राप्त करें, प्राधिकरण पत्र बनाएं और अनुपालन सुनिश्चित करें।',
    te: 'క్లోజ్డ్ లోన్‌లను ఆడిట్ చేయండి, రాని NOCలను పొందండి, అధికార పత్రాలను రూపొందించండి.',
  },
  backToDashboard: { en: 'Back to Dashboard', hi: 'डैशबोर्ड पर वापस जाएं', te: 'డ్యాష్‌బోర్డ్‌కు తిరిగి వెళ్ళండి' },
  checkBeforeIPay: { en: 'Check before I pay', hi: 'भुगतान करने से पहले जांचें', te: 'నేను చెల్లించే ముందు తనిఖీ చేయండి' },
  exploreLenderDemo: { en: 'Explore lender demo', hi: 'ऋणदाता डेमो देखें', te: 'రుణదాత డెమో చూడండి' },
  auditClosedLoanBtn: { en: 'Audit Closed Loan', hi: 'बंद लोन ऑडिट', te: 'క్లోజ్డ్ లోన్ ఆడిట్' },
  navJudgeMode: { en: 'Judge Mode', hi: 'जज मोड', te: 'జడ్జ్ మోడ్' },
  navSafety: { en: 'Safety', hi: 'सुरक्षा', te: 'భద్రత' },
  NAVSAFETY: { en: 'Safety', hi: 'सुरक्षा', te: 'భద్రత' },
  privacyAndSafety: { en: 'Privacy & Safety', hi: 'गोपनीयता और सुरक्षा', te: 'గోప్యత & భద్రత' },
};

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'en',
  setLang: () => {},
  t: (key, fallback) => translations[key]?.en || fallback || key,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('clear_emi_lang') as Language;
      if (saved && ['en', 'hi', 'te'].includes(saved)) {
        setLangState(saved);
      }
    } catch {}
  }, []);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    try {
      localStorage.setItem('clear_emi_lang', newLang);
    } catch {}
  };

  const t = (key: string, fallback?: string) => {
    return translations[key]?.[lang] || translations[key]?.en || fallback || key;
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export const LanguageProvider = I18nProvider;

export function useI18n() {
  return useContext(I18nContext);
}

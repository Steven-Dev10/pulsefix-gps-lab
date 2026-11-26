export type Language = 'en' | 'ar';

export interface StorySceneCopy {
  stepNumber: string;
  badge: string;
  title: string;
  kidExplanation: string;
  tryItPrompt: string;
  ahaNote: string;
}

export interface TranslationBundle {
  brandName: string;
  pages: {
    story: string;
    lab: string;
    realGps: string;
    math: string;
  };
  themeLight: string;
  themeDark: string;
  resetLab: string;
  storyPage: {
    progressLabel: string;
    prevButton: string;
    nextButton: string;
    finishToLab: string;
    clockSliderLabel: string;
    clockMistakeNone: string;
    clockMistakeHint: string;
    fixButton: string;
    fixingLabel: string;
    fixedSuccess: string;
    einsteinToggleLabel: string;
    einsteinOnText: string;
    einsteinOffText: string;
    spreadButton: string;
    cornerButton: string;
    dragHint: string;
    scenes: StorySceneCopy[];
  };
  labPage: {
    title: string;
    subtitle: string;
    mode2d: string;
    mode3d: string;
  };
  telemetry: {
    posError: string;
    clockRecovered: string;
    gdopLabel: string;
    solverState: string;
    statusConverged: string;
    statusErrorGap: string;
    statusRelativityDrift: string;
    statusUnderdetermined: string;
    gdopRatings: {
      excellent: string;
      good: string;
      moderate: string;
      poor: string;
      critical: string;
    };
  };
  controls: {
    sectionClock: string;
    clockBiasLabel: string;
    clockOffsetHint: string;
    clockSolverLabel: string;
    naiveMode: string;
    gaussNewtonMode: string;
    sectionSatellites: string;
    activeSatsLabel: string;
    satCountHint2D: string;
    satCountHint3D: string;
    geometryPresetLabel: string;
    presetSpread: string;
    presetClustered: string;
    noiseLabel: string;
    sectionRelativity: string;
    relativityToggleLabel: string;
    relativityOn: string;
    relativityOff: string;
    relativityDaysLabel: string;
    relativityImpact: string;
    playbackTitle: string;
    playConvergence: string;
    pausePlayback: string;
    stepForward: string;
    resetSteps: string;
    iterPrefix: string;
  };
  canvas2d: {
    title: string;
    subtitle: string;
    dragHint: string;
    legendTrue: string;
    legendMeasured: string;
    legendCorrected: string;
    legendErrorGap: string;
    legendGdopEllipse: string;
    youLabel: string;
    estLabel: string;
    errorGapBanner: string;
    driftBanner: string;
    metersUnit: string;
    kmUnit: string;
    usUnit: string;
  };
  orbit3d: {
    title: string;
    subtitle: string;
    camGlobal: string;
    camHorizon: string;
    camCluster: string;
    hideControls: string;
    showControls: string;
    hoverPrompt: string;
    meoAltitudeNote: string;
    satTooltipRange: string;
    satTooltipCorrected: string;
  };
  mathPage: {
    title: string;
    subtitle: string;
  };
  xray: {
    title: string;
    subtitle: string;
    equationsTitle: string;
    eqPseudorangeDesc: string;
    eqUpdateDesc: string;
    eqGdopDesc: string;
    iterationsTitle: string;
    colStep: string;
    colX: string;
    colY: string;
    colBias: string;
    colResidual: string;
    chartTitle: string;
    verifyButton: string;
    verifyPass: string;
    verifyFail: string;
    verify2dLabel: string;
    verify3dLabel: string;
    clickRowHint: string;
  };
  physicsSection: {
    heading: string;
    subheading: string;
    cards: Array<{
      index: string;
      title: string;
      metric: string;
      body: string;
    }>;
  };
  realGpsPage: {
    title: string;
    subtitle: string;
    modeGps: string;
    modeRoute: string;
    cityLabel: string;
    cities: Record<'cairo' | 'tokyo' | 'newyork' | 'paris' | 'sydney', string>;
    mapHintGps: string;
    mapHintRoute: string;
    zoomIn: string;
    zoomOut: string;
    fitMap: string;
    gpsStatusTitle: string;
    fixQualityLabel: string;
    lockedSatsLabel: string;
    accuracyLabel: string;
    satellitesTitle: string;
    satLocked: string;
    satBlocked: string;
    satOff: string;
    teleportTitle: string;
    openSkyBtn: string;
    signalGapBtn: string;
    relayOnBtn: string;
    relayOffBtn: string;
    fromLabel: string;
    toLabel: string;
    swapBtn: string;
    clickTargetHint: string;
    algoLabel: string;
    splitCompare: string;
    trafficLabel: string;
    satOverlayLabel: string;
    playBtn: string;
    pauseBtn: string;
    stepBtn: string;
    replayBtn: string;
    startNavBtn: string;
    exitNavBtn: string;
    distanceLabel: string;
    etaLabel: string;
    searchedLabel: string;
    directionsTitle: string;
    arrivedTitle: string;
    arrivedDesc: string;
    attribution: string;
  };
  footer: {
    note: string;
    constants: string;
  };
}

export const translations: Record<Language, TranslationBundle> = {
  en: {
    brandName: 'PulseFix',
    pages: {
      story: '1. Story',
      lab: '2. 2D & 3D Lab',
      realGps: '3. Real GPS',
      math: '4. Judge Math',
    },
    themeLight: 'Light',
    themeDark: 'Dark',
    resetLab: 'Reset',
    storyPage: {
      progressLabel: 'Step',
      prevButton: 'Back',
      nextButton: 'Next Step',
      finishToLab: 'Open Full 2D & 3D Lab',
      clockSliderLabel: 'How wrong is your phone watch?',
      clockMistakeNone: 'Watch is exact (0 μs)',
      clockMistakeHint: 'Every 1 tiny tick adds 300 m to every circle!',
      fixButton: 'Shrink Circles & Fix My Watch!',
      fixingLabel: 'Guessing & shrinking...',
      fixedSuccess: 'Circles snapped shut! Found you AND fixed your watch.',
      einsteinToggleLabel: "Einstein's Space Clock Rule",
      einsteinOnText: 'ON · Clocks match Earth',
      einsteinOffText: 'OFF · Drifting 11.5 km/day!',
      spreadButton: 'Spread Friends Out',
      cornerButton: 'Hide All in One Corner',
      dragHint: 'Tip: Drag "YOU" or any satellite circle on the map!',
      scenes: [
        {
          stepNumber: '1',
          badge: 'No Space Cameras',
          title: 'Satellites Shout, Your Phone Listens',
          kidExplanation:
            'A GPS satellite cannot see you! It is like a friend standing in space shouting two things: "Here is where I am, and my watch says 12:00!" Your phone checks how long the shout took to arrive and draws a circle around each satellite. Where the circles cross is YOU.',
          tryItPrompt: 'Grab the black "YOU" dot on the map and drag it around!',
          ahaNote: 'Notice how the circles always cross right on top of you when your watch is exact.',
        },
        {
          stepNumber: '2',
          badge: 'The Watch Problem',
          title: 'Uh-oh! A Tiny Clock Mistake Breaks Everything',
          kidExplanation:
            'Your phone has a cheap watch, not a giant space atomic clock. Because radio signals travel super fast (300 meters in one millionth of a second!), even a tiny watch mistake makes EVERY circle too big. Now the circles refuse to meet at one dot!',
          tryItPrompt: 'Slide your phone watch mistake right or left and watch the red gap appear.',
          ahaNote: 'That red gap is why two or three circles with a bad watch cannot find you!',
        },
        {
          stepNumber: '3',
          badge: 'The Smart Trick',
          title: 'Ask 1 Extra Friend & Shrink All Circles Together',
          kidExplanation:
            'How does your phone fix a wrong watch without calling NASA? It uses 3 satellites in 2D (or 4 in real 3D space) and plays a smart guessing game: it shrinks or grows ALL circles by the exact same amount until they touch at ONE single point!',
          tryItPrompt: 'Press the blue button below to watch the circles shrink and snap shut.',
          ahaNote: 'In one move, your phone discovers both your location AND its own watch mistake!',
        },
        {
          stepNumber: '4',
          badge: 'Space & Sky Rules',
          title: 'Einstein’s Clock Rule & Hiding in One Corner',
          kidExplanation:
            'Two cool space rules also matter: First, clocks in space tick slightly faster because gravity is weaker—without Einstein’s math, your pin drifts 11.5 km every day! Second, if all satellites bunch up in one corner of the sky, their circles cross at blurry angles.',
          tryItPrompt: 'Try turning Einstein’s rule OFF, or bunch all satellites into one corner!',
          ahaNote: 'Great! Ready to explore freely in 2D & 3D or inspect the math formulas?',
        },
      ],
    },
    labPage: {
      title: 'Interactive GPS Sandbox',
      subtitle: 'Switch freely between the 2D flat map and the 3D Earth orbit view.',
      mode2d: '2D Flat Map',
      mode3d: '3D Earth Orbit',
    },
    telemetry: {
      posError: 'Map Error',
      clockRecovered: 'Watch Fix Found',
      gdopLabel: 'Sky Spread (GDOP)',
      solverState: 'Status',
      statusConverged: '● Found You!',
      statusErrorGap: '▲ Circles Don’t Touch',
      statusRelativityDrift: '✖ Space Clock Drifting',
      statusUnderdetermined: '▲ Need 1 More Satellite',
      gdopRatings: {
        excellent: 'Great Spread',
        good: 'Good Spread',
        moderate: 'Okay Spread',
        poor: 'Crowded Corner',
        critical: 'All Bunched Up',
      },
    },
    controls: {
      sectionClock: '1. Phone Watch & Guessing Trick',
      clockBiasLabel: 'Phone Watch Mistake',
      clockOffsetHint: 'Extra circle size before fix',
      clockSolverLabel: 'How should the phone solve?',
      naiveMode: 'Ignore Watch Mistake',
      gaussNewtonMode: 'Auto-Fix Watch (Gauss-Newton)',
      sectionSatellites: '2. Satellites in the Sky',
      activeSatsLabel: 'Turn Satellites On / Off',
      satCountHint2D: 'Needs at least 3 satellites in 2D to fix your watch',
      satCountHint3D: 'Needs at least 4 satellites in 3D space',
      geometryPresetLabel: 'Where are they in the sky?',
      presetSpread: 'Spread Out',
      presetClustered: 'All in One Corner',
      noiseLabel: 'Air & Weather Wobble',
      sectionRelativity: '3. Einstein’s Space Clock Rule',
      relativityToggleLabel: 'Einstein Correction (+38.5 μs/day)',
      relativityOn: 'ON · Accurate',
      relativityOff: 'OFF · Drifting!',
      relativityDaysLabel: 'Days without Einstein’s rule',
      relativityImpact: 'Daily map drift',
      playbackTitle: 'Watch Step-by-Step Shrinking',
      playConvergence: 'Play Steps',
      pausePlayback: 'Pause',
      stepForward: '1 Step',
      resetSteps: 'Final',
      iterPrefix: 'Step',
    },
    canvas2d: {
      title: '2D Distance Circles Map',
      subtitle: 'Drag any satellite or the black "YOU" dot directly',
      dragHint: 'Drag YOU or Satellites',
      legendTrue: 'True distance',
      legendMeasured: 'Wrong-watch circle',
      legendCorrected: 'Fixed circle',
      legendErrorGap: 'Error gap',
      legendGdopEllipse: 'Blur zone (GDOP)',
      youLabel: 'YOU',
      estLabel: 'GPS Guess',
      errorGapBanner: 'Circles do not meet at one dot because your phone watch is off!',
      driftBanner: 'Einstein rule is OFF: space clocks are ticking faster and drifting away!',
      metersUnit: 'm',
      kmUnit: 'km',
      usUnit: 'μs',
    },
    orbit3d: {
      title: '3D Earth & Space Satellites',
      subtitle: 'Drag to spin Earth · 4 satellites solve your 3D spot & watch together',
      camGlobal: 'Whole Earth',
      camHorizon: 'Ground View',
      camCluster: 'Look Down',
      hideControls: 'Hide Buttons',
      showControls: 'Camera Views',
      hoverPrompt: 'Point at a satellite to see its distance',
      meoAltitudeNote: '20,200 km up in space · 4 Satellites',
      satTooltipRange: 'Raw Distance',
      satTooltipCorrected: 'Fixed Distance',
    },
    mathPage: {
      title: 'Under the Hood: Hackathon Judge Math',
      subtitle:
        'Full Gauss-Newton matrix solver, residual convergence trace, GDOP geometry, and < 0.001 accuracy verification.',
    },
    xray: {
      title: 'X-Ray Math Inspector',
      subtitle: 'Live Gauss-Newton linearization, residual minimization, and GDOP covariance',
      equationsTitle: 'Core Governing Equations',
      eqPseudorangeDesc: 'Measured pseudorange includes receiver clock bias b = c · Δt',
      eqUpdateDesc: 'Gauss-Newton step solves position & clock bias together',
      eqGdopDesc: 'Geometry Dilution of Precision from unit line-of-sight matrix H',
      iterationsTitle: 'Gauss-Newton Iteration Trace',
      colStep: 'Step k',
      colX: 'x (m)',
      colY: 'y (m)',
      colBias: 'Δt (μs)',
      colResidual: 'RMS Gap ‖r‖',
      chartTitle: 'Residual Convergence Curve (m)',
      verifyButton: 'Verify solveGPS() Precision (< 0.001)',
      verifyPass: 'PASS · Converged below 0.001 tolerance',
      verifyFail: 'FAIL · Tolerance exceeded',
      verify2dLabel: '2D (3 Satellites → x, y, Δt)',
      verify3dLabel: '3D (4 Satellites → x, y, z, Δt)',
      clickRowHint: 'Click any step row to inspect it on the 2D Lab page',
    },
    physicsSection: {
      heading: 'Four Principles Behind Every GPS Fix',
      subheading: 'Why a pocket receiver relies on atomic physics, linear algebra, and general relativity.',
      cards: [
        {
          index: '01',
          title: 'Broadcast Only, Never Tracked',
          metric: '1-Way Radio · 1.575 GHz',
          body: 'GPS satellites are passive space lighthouses. They never receive signals from your phone—they only broadcast coordinates and an atomic timestamp.',
        },
        {
          index: '02',
          title: 'The 300 m/μs Quartz Trap',
          metric: 'c = 299.79 m/μs',
          body: 'Light travels ~300 meters every microsecond. Even a tiny 2 μs quartz clock error in your phone inflates every circle by 600 meters, creating an unsolvable gap.',
        },
        {
          index: '03',
          title: 'Four Unknowns Need Four Satellites',
          metric: 'Solve (x, y, z, Δt)',
          body: 'Because receiver clock bias Δt is unknown, 2D needs 3 satellites and 3D needs 4. Gauss-Newton adjusts all spheres by the exact same Δt until they meet.',
        },
        {
          index: '04',
          title: 'Einstein’s +38.5 μs Daily Proof',
          metric: '+45.7 − 7.2 = +38.5 μs/day',
          body: 'Weaker gravity speeds satellite clocks up (+45.7 μs/day), while orbital speed slows them down (−7.2 μs/day). Without correction, GPS drifts ~11.5 km/day.',
        },
      ],
    },
    realGpsPage: {
      title: 'Real-World GPS & City Navigation',
      subtitle:
        'Test live satellite trilateration, urban canyon dead zones, road-graph snapping, and A* / Dijkstra routing on real city streets.',
      modeGps: 'GPS Signal & Dead Zones',
      modeRoute: 'City Routing & Nav',
      cityLabel: 'Real City Street Map',
      cities: {
        cairo: 'Cairo',
        tokyo: 'Tokyo',
        newyork: 'New York',
        paris: 'Paris',
        sydney: 'Sydney',
      },
      mapHintGps: 'Click any street to move your GPS car receiver',
      mapHintRoute: 'Click the map to set Origin / Destination',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      fitMap: 'Fit map',
      gpsStatusTitle: 'Receiver GPS Fix',
      fixQualityLabel: 'Fix State',
      lockedSatsLabel: 'Locked Satellites',
      accuracyLabel: 'Uncertainty',
      satellitesTitle: 'Toggle Orbiting Satellites',
      satLocked: 'Locked',
      satBlocked: 'Blocked',
      satOff: 'Off',
      teleportTitle: 'Test Real-World Signal Conditions',
      openSkyBtn: 'Open Sky Street',
      signalGapBtn: 'Enter Signal Gap',
      relayOnBtn: 'Relay Beacon: ON',
      relayOffBtn: 'Deploy Relay Beacon',
      fromLabel: 'Start Landmark',
      toLabel: 'Destination',
      swapBtn: 'Swap',
      clickTargetHint: 'Map click updates:',
      algoLabel: 'Routing Algorithm',
      splitCompare: 'Split Compare',
      trafficLabel: 'Live Traffic',
      satOverlayLabel: 'Show Satellites',
      playBtn: 'Play',
      pauseBtn: 'Pause',
      stepBtn: 'Step',
      replayBtn: 'Replay',
      startNavBtn: 'Start Turn-by-Turn Nav',
      exitNavBtn: 'Exit Nav',
      distanceLabel: 'Distance',
      etaLabel: 'Est. Time',
      searchedLabel: 'Nodes Explored',
      directionsTitle: 'Turn-by-Turn Route Steps',
      arrivedTitle: 'Arrived at destination',
      arrivedDesc: 'You have reached your destination',
      attribution: 'Real city road graph simulator (Cairo, Tokyo, New York, Paris, Sydney)',
    },
    footer: {
      note: 'PulseFix GPS Explorer · Interactive 2D & 3D Physics Lab',
      constants: 'Speed of light ≈ 300 m/μs · Relativity = +38.5 μs/day',
    },
  },
  ar: {
    brandName: 'PulseFix',
    pages: {
      story: '١. القصة',
      lab: '٢. المعمل 2D و 3D',
      realGps: '٣. مثال واقعي',
      math: '٤. المعادلات',
    },
    themeLight: 'نهاري',
    themeDark: 'ليلي',
    resetLab: 'إعادة ضبط',
    storyPage: {
      progressLabel: 'خطوة',
      prevButton: 'السابق',
      nextButton: 'الخطوة التالية',
      finishToLab: 'افتح المعمل الكامل 2D و 3D',
      clockSliderLabel: 'قد إيه ساعة موبايلك مغلوطة؟',
      clockMistakeNone: 'الساعة مضبوطة تماماً (0 μs)',
      clockMistakeHint: 'كل غلطة صغيرة جداً بتكبر كل دائرة 300 متر!',
      fixButton: 'صغّر الدوائر وصلّح ساعتي!',
      fixingLabel: 'جاري التصغير والبحث...',
      fixedSuccess: 'الدوائر قفلت على نقطة واحدة! عرفنا مكانك وصلّحنا ساعتك.',
      einsteinToggleLabel: 'قاعدة أينشتاين لساعة الفضاء',
      einsteinOnText: 'مُفعّلة · الساعة مضبوطة مع الأرض',
      einsteinOffText: 'مُطفأة · النقطة بتهرب 11.5 كم/يوم!',
      spreadButton: 'وزّع الأقمار في السماء',
      cornerButton: 'اجمعهم في ركن واحد',
      dragHint: 'جرّب تسحب نقطة «أنت» أو أي قمر صناعي بإيدك على الخريطة!',
      scenes: [
        {
          stepNumber: '1',
          badge: 'لا توجد كاميرات فضائية',
          title: 'القمر الصناعي بينادي، وموبايلك بيسمع',
          kidExplanation:
            'القمر الصناعي مش شايفك أصلاً! تخيّله زي صاحبك في الفضاء بينادي ويقول حاجتين: «أنا في المكان الفلاني، والساعة دلوقتي 12 بالضبط!». موبايلك بيحسب الصوت وصل في قد إيه ويرسم دائرة حوالين كل قمر. المكان اللي الدوائر بتتقابل فيه هو مكانك.',
          tryItPrompt: 'امسك النقطة السوداء «أنت» وحركها في أي مكان على الخريطة!',
          ahaNote: 'لاحظ إن الدوائر دايماً بتتقابل عندك بالضبط طول ما ساعتك مضبوطة.',
        },
        {
          stepNumber: '2',
          badge: 'مشكلة ساعة الموبايل',
          title: 'أوبس! غلطة ساعة صغيرة بتبوظ الدوائر',
          kidExplanation:
            'ساعة موبايلك رخيصة ومش ذرية. ولأن إشارة الراديو سريعة جداً (بتجري 300 متر في جزء من مليون من الثانية!)، أي غلطة صغيرة في ساعة موبايلك بتكبر كل الدوائر غصب عنها. النتيجة؟ الدوائر بتبعد عن بعض ومش بتتلمس!',
          tryItPrompt: 'حرّك شريط غلطة الساعة يمين أو شمال وشوف الفجوة الحمراء بتظهر إزاي.',
          ahaNote: 'الفجوة الحمراء دي هي السبب إن ساعتين أو تلات دوائر بساعة غلط مش كفاية!',
        },
        {
          stepNumber: '3',
          badge: 'الحل الذكي',
          title: 'اسأل قمر زيادة وصغّر كل الدوائر مع بعض',
          kidExplanation:
            'طيب الموبايل يصلّح ساعته إزاي من غير ما يكلم ناسا؟ بيزوّد قمر ثالث (أو رابع في الفضاء الحقيقي) ويلعب لعبة ذكية: يفضل يصغّر أو يكبّر كل الدوائر بنفس المقاس بالضبط لحد ما يتقابلوا في نقطة واحدة!',
          tryItPrompt: 'اضغط الزر الأزرق تحت وشوف الدوائر وهي بتصغر وتقفل على مكانك.',
          ahaNote: 'في لحظة واحدة، موبايلك عرف مكانك وكمان صلّح ساعته لوحده!',
        },
        {
          stepNumber: '4',
          badge: 'قوانين الفضاء والسماء',
          title: 'ساعة أينشتاين وتجمّع الأقمار في ركن واحد',
          kidExplanation:
            'في حاجتين مهمين في الفضاء: أولاً الجاذبية فوق أضعف، فالساعات في الفضاء بتمشي أسرع شوية—لو نسينا معادلة أينشتاين، نقطتك على الخريطة بتسرح 11.5 كم كل يوم! ثانياً لو كل الأقمار اتجمعت في ركن واحد في السماء، تقاطع الدوائر بيبقى مهزوز ومش دقيق.',
          tryItPrompt: 'جرّب تطفي قاعدة أينشتاين، أو تجمّع الأقمار في ركن واحد!',
          ahaNote: 'ممتاز! دلوقتي تقدر تلعب بحرية في المعمل 2D و 3D أو تشوف المعادلات.',
        },
      ],
    },
    labPage: {
      title: 'معمل الـ GPS التفاعلي',
      subtitle: 'بدّل براحتك بين الخريطة المسطحة 2D وكوكب الأرض ثلاثي الأبعاد 3D.',
      mode2d: 'خريطة 2D',
      mode3d: 'مدار الفضاء 3D',
    },
    telemetry: {
      posError: 'خطأ الخريطة',
      clockRecovered: 'تصليح الساعة',
      gdopLabel: 'توزيع السماء (GDOP)',
      solverState: 'الحالة',
      statusConverged: '● لقيناك بدقة!',
      statusErrorGap: '▲ الدوائر مش متلامسة',
      statusRelativityDrift: '✖ الساعة بتسرح في الفضاء',
      statusUnderdetermined: '▲ محتاجين قمر زيادة',
      gdopRatings: {
        excellent: 'توزيع ممتاز',
        good: 'توزيع كويس',
        moderate: 'توزيع متوسط',
        poor: 'ركن مزدحم',
        critical: 'متجمعين جداً',
      },
    },
    controls: {
      sectionClock: '١. ساعة الموبايل ولعبة التخمين',
      clockBiasLabel: 'غلطة ساعة الموبايل',
      clockOffsetHint: 'زيادة حجم الدوائر قبل الحل',
      clockSolverLabel: 'الموبايل يحل إزاي؟',
      naiveMode: 'تجاهل غلطة الساعة',
      gaussNewtonMode: 'صلّح الساعة تلقائياً (Gauss-Newton)',
      sectionSatellites: '٢. الأقمار الصناعية في السماء',
      activeSatsLabel: 'شغّل أو اطفي الأقمار',
      satCountHint2D: 'بنحتاج 3 أقمار على الأقل في 2D لتصليح الساعة',
      satCountHint3D: 'بنحتاج 4 أقمار في الفضاء الثلاثي 3D',
      geometryPresetLabel: 'مكانهم فين في السماء؟',
      presetSpread: 'متوزعين صح',
      presetClustered: 'متجمعين في ركن واحد',
      noiseLabel: 'تشويش الجو والهواء',
      sectionRelativity: '٣. قاعدة أينشتاين لساعة الفضاء',
      relativityToggleLabel: 'تصحيح أينشتاين (+38.5 μs/يوم)',
      relativityOn: 'شغال · مضبوط',
      relativityOff: 'مُطفأ · بيسرح!',
      relativityDaysLabel: 'أيام بدون قاعدة أينشتاين',
      relativityImpact: 'الانحراف اليومي',
      playbackTitle: 'شوف الدوائر وهي بتصغر خطوة بخطوة',
      playConvergence: 'تشغيل الخطوات',
      pausePlayback: 'إيقاف',
      stepForward: 'خطوة',
      resetSteps: 'النهائي',
      iterPrefix: 'خطوة',
    },
    canvas2d: {
      title: 'خريطة دوائر المسافة 2D',
      subtitle: 'اسحب أي قمر أو نقطة «أنت» السوداء مباشرة',
      dragHint: 'اسحب «أنت» أو الأقمار',
      legendTrue: 'المسافة الحقيقية',
      legendMeasured: 'دائرة الساعة المغلوطة',
      legendCorrected: 'الدائرة بعد التصحيح',
      legendErrorGap: 'فجوة الخطأ',
      legendGdopEllipse: 'منطقة الاهتزاز (GDOP)',
      youLabel: 'أنت',
      estLabel: 'تخمين الـ GPS',
      errorGapBanner: 'الدوائر مش بتتقابل في نقطة واحدة لأن ساعة الموبايل مش مضبوطة!',
      driftBanner: 'قاعدة أينشتاين مطفية: ساعات الفضاء بتجري والموقع بيسرح بعيد!',
      metersUnit: 'م',
      kmUnit: 'كم',
      usUnit: 'μs',
    },
    orbit3d: {
      title: 'الأرض والأقمار في الفضاء 3D',
      subtitle: 'اسحب لتدوير الأرض · 4 أقمار تحدد مكانك 3D وساعتك معاً',
      camGlobal: 'الأرض كلها',
      camHorizon: 'من عندك',
      camCluster: 'نظرة من فوق',
      hideControls: 'إخفاء الأزرار',
      showControls: 'زوايا الكاميرا',
      hoverPrompt: 'وقّف الماوس على أي قمر عشان تشوف مسافته',
      meoAltitudeNote: 'ارتفاع 20,200 كم · 4 أقمار',
      satTooltipRange: 'المسافة الخام',
      satTooltipCorrected: 'بعد التصحيح',
    },
    mathPage: {
      title: 'تحت الغطاء: رياضيات المحكّمين',
      subtitle:
        'معادلات Gauss-Newton، مصفوفة الجاكوبيان، منحنى تقارب الخطأ، واختبار دقة solveGPS() أقل من 0.001.',
    },
    xray: {
      title: 'مفتّش المعادلات (X-Ray Math)',
      subtitle: 'تفاصيل تقارب Gauss-Newton الحية ومعامل GDOP الهندسي',
      equationsTitle: 'المعادلات الرياضية الأساسية',
      eqPseudorangeDesc: 'المدى المقاس يضم انحياز ساعة المستقبِل b = c · Δt',
      eqUpdateDesc: 'خطوة Gauss-Newton تحدّث الموقع وخطأ الساعة معاً',
      eqGdopDesc: 'معامل تضخم الخطأ الهندسي من مصفوفة اتجاهات الأقمار H',
      iterationsTitle: 'سجل تكرارات Gauss-Newton',
      colStep: 'الخطوة k',
      colX: 'x (م)',
      colY: 'y (م)',
      colBias: 'Δt (μs)',
      colResidual: 'الفجوة ‖r‖',
      chartTitle: 'منحنى تلاشي الفجوة (متر)',
      verifyButton: 'اختبار دقة solveGPS() (أقل من 0.001)',
      verifyPass: 'ناجح · تقارب بدقة أفضل من 0.001',
      verifyFail: 'فشل · تجاوز حد الدقة',
      verify2dLabel: 'ثنائي الأبعاد (3 أقمار ← x, y, Δt)',
      verify3dLabel: 'ثلاثي الأبعاد (4 أقمار ← x, y, z, Δt)',
      clickRowHint: 'اضغط على أي صف لمعاينته على الخريطة',
    },
    physicsSection: {
      heading: 'أربع حقائق فيزيائية وراء كل إشارة GPS',
      subheading: 'كيف يجتمع البث الإذاعي والجبر الخطي ونسبية أينشتاين داخل هاتفك.',
      cards: [
        {
          index: '01',
          title: 'بث باتجاه واحد وليس تعقباً',
          metric: 'إشارة راديو · 1.575 GHz',
          body: 'الأقمار الصناعية تعمل كمنارات فضائية صامتة؛ لا تستقبل شيئاً من هاتفك بل تبث موقعها والوقت الذري فقط.',
        },
        {
          index: '02',
          title: 'فخ الميكروثانية (300 م/μs)',
          metric: 'c = 299.79 m/μs',
          body: 'يقطع الضوء ~300 متر في الميكروثانية الواحدة. خطأ بسيط قدره 2 μs في ساعة هاتفك يكبّر كل الدوائر 600 متر ويفشل التقاطع.',
        },
        {
          index: '03',
          title: 'أربعة مجاهيل تحتاج أربعة أقمار',
          metric: 'حل (x, y, z, Δt)',
          body: 'لأن خطأ الساعة Δt مجهول، نحتاج 3 أقمار في 2D و4 أقمار في 3D. تقوم Gauss-Newton بتعديل كل الدوائر بنفس Δt حتى تجتمع في نقطة واحدة.',
        },
        {
          index: '04',
          title: 'إثبات أينشتاين: +38.5 μs يومياً',
          metric: '+45.7 − 7.2 = +38.5 μs/يوم',
          body: 'ضعف الجاذبية يسرّع ساعة القمر (+45.7 μs) وسرعته المدارية تبطئها (−7.2 μs). بدون هذا التصحيح ينحرف موقعك ~11.5 كم يومياً.',
        },
      ],
    },
    realGpsPage: {
      title: 'مثال عملي: الـ GPS والملاحة في شوارع حقيقية',
      subtitle:
        'جرّب إشارات الأقمار الصناعية، مناطق فقدان الإشارة في الأنفاق والمباني، وتثبيت السيارة على الطريق وحساب المسار بأقصر طريق.',
      modeGps: 'إشارة الـ GPS والأنفاق',
      modeRoute: 'الملاحة وشوارع المدينة',
      cityLabel: 'خريطة شوارع حقيقية',
      cities: {
        cairo: 'القاهرة',
        tokyo: 'طوكيو',
        newyork: 'نيويورك',
        paris: 'باريس',
        sydney: 'سيدني',
      },
      mapHintGps: 'اضغط على أي شارع لتحريك السيارة المستقبِلة للـ GPS',
      mapHintRoute: 'اضغط على الخريطة لتحديد نقطة البداية أو الوصول',
      zoomIn: 'تكبير',
      zoomOut: 'تصغير',
      fitMap: 'ملاءمة الخريطة',
      gpsStatusTitle: 'حالة التقاط الـ GPS',
      fixQualityLabel: 'جودة الإشارة',
      lockedSatsLabel: 'الأقمار المتصلة',
      accuracyLabel: 'هامش الخطأ',
      satellitesTitle: 'تشغيل / إيقاف الأقمار الصناعية',
      satLocked: 'متصل',
      satBlocked: 'محجوب',
      satOff: 'متوقف',
      teleportTitle: 'اختبر ظروف الإشارة الحقيقية',
      openSkyBtn: 'شارع بسماء مفتوحة',
      signalGapBtn: 'ادخل نفق / منطقة ظل',
      relayOnBtn: 'مقوّي الإشارة: شغال',
      relayOffBtn: 'شغّل مقوّي الإشارة',
      fromLabel: 'نقطة البداية',
      toLabel: 'الوجهة',
      swapBtn: 'تبديل',
      clickTargetHint: 'الضغط على الخريطة يحدد:',
      algoLabel: 'خوارزمية البحث',
      splitCompare: 'مقارنة A* و Dijkstra',
      trafficLabel: 'الزحام المروري',
      satOverlayLabel: 'إظهار الأقمار',
      playBtn: 'تشغيل',
      pauseBtn: 'إيقاف',
      stepBtn: 'خطوة',
      replayBtn: 'إعادة',
      startNavBtn: 'ابدأ التوجيه خطوة بخطوة',
      exitNavBtn: 'إنهاء التوجيه',
      distanceLabel: 'المسافة',
      etaLabel: 'الوقت المتوقع',
      searchedLabel: 'العقد المفحوصة',
      directionsTitle: 'خطوات الاتجاه خطوة بخطوة',
      arrivedTitle: 'وصلت إلى وجهتك',
      arrivedDesc: 'تم الوصول إلى الوجهة بنجاح',
      attribution: 'محاكي شبكات طرق حقيقية (القاهرة، طوكيو، نيويورك، باريس، سيدني)',
    },
    footer: {
      note: 'مختبر PulseFix التعليمي للـ GPS · تجربة تفاعلية 2D و 3D',
      constants: 'سرعة الضوء ≈ 300 م/μs · النسبية = +38.5 μs/يوم',
    },
  },
};

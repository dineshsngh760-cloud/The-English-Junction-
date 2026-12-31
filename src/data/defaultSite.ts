import { SiteData } from '../types/site';

export const IMG_HERO = './src/assets/images/hero_real_classroom_1798720121980.jpg';
export const IMG_ABOUT = './src/assets/images/real_mentor_portrait_1798720122059.jpg';
export const IMG_SPOKEN = './src/assets/images/real_academy_campus_1798720124429.jpg';
export const IMG_PUBLIC_SPEAKING = './src/assets/images/real_public_speaking_1798720122963.jpg';
export const IMG_INTERVIEW = './src/assets/images/real_interview_coaching_1798720122119.jpg';
export const IMG_DISCUSSION = './src/assets/images/real_group_discussion_1798720124388.jpg';

const IMG_ALT_HERO = './src/assets/images/hero_academy_session_1798718902053.jpg';
const IMG_ALT_ABOUT = './src/assets/images/about_institute_studio_1798718901449.jpg';
const IMG_ALT_SPOKEN = './src/assets/images/course_spoken_english_1798718901578.jpg';
const IMG_ALT_SPEAKING = './src/assets/images/course_public_speaking_1798718903076.jpg';
const IMG_ALT_INTERVIEW = './src/assets/images/course_interview_prep_1798718902198.jpg';
const IMG_ALT_DISCUSSION = './src/assets/images/experience_group_discussion_1798718902825.jpg';

export const DEFAULT_SITE_DATA: SiteData = {
  settings: {
    brandName: 'THE ENGLISH JUNCTION',
    tagline: 'English Communication Academy · M.P. Nagar, Bhopal',
    logoUrl: '',
    faviconUrl: '',
    primaryColor: '#0B1222',
    secondaryColor: '#4B7BFF',
    electricColor: '#6E96FF',
    accentColor: '#F5B951',
    backgroundColor: '#070B14',
    textColor: '#F4F7FC',
    headingFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    buttonStyle: 'rounded',
    borderRadius: 16,
  },
  navigation: [
    { id: 'nav-home', label: 'Home', href: '#home', visible: true },
    { id: 'nav-about', label: 'About', href: '#about', visible: true },
    { id: 'nav-courses', label: 'Courses', href: '#courses', visible: true },
    { id: 'nav-coaching-ai', label: 'AI Studio', href: '#coaching-ai', visible: true },
    { id: 'nav-schedule', label: 'Schedule', href: '#schedule', visible: true },
    { id: 'nav-gallery', label: 'Gallery', href: '#gallery', visible: true },
    { id: 'nav-contact', label: 'Contact', href: '#contact', visible: true },
  ],
  hero: {
    headlineLine1: 'Speak English.',
    headlineLine2: 'Build Confidence.',
    headlineLine3: 'Unlock Your Future.',
    supportingText:
      'Transform the way you communicate with practical English learning, interactive activities and confidence-building experiences at The English Junction, M.P. Nagar, Bhopal.',
    primaryCtaLabel: 'Explore Our Courses',
    primaryCtaHref: '#courses',
    secondaryCtaLabel: 'Talk to Us',
    secondaryCtaHref: '#enquiry',
    heroImageUrl: IMG_HERO,
    heroImageAlt: 'Students and mentor in an interactive English speaking circle at The English Junction',
    floatingCards: [
      {
        id: 'hc-1',
        title: 'Practical English Learning',
        subtitle: 'Everyday conversation focus',
        icon: 'MessageSquare',
      },
      {
        id: 'hc-2',
        title: 'Communication Skills',
        subtitle: 'Active listening & expression',
        icon: 'Mic',
      },
      {
        id: 'hc-3',
        title: 'Confidence Building',
        subtitle: 'Supportive speaking sessions',
        icon: 'Compass',
      },
    ],
  },
  highlights: [
    {
      id: 'hl-1',
      title: 'Practical Learning',
      description: 'Focused on real conversations rather than rote memorization.',
      icon: 'BookOpen',
    },
    {
      id: 'hl-2',
      title: 'Interactive Sessions',
      description: 'Small-group dialogue, role plays, and guided speaking practice.',
      icon: 'Users',
    },
    {
      id: 'hl-3',
      title: 'Communication Development',
      description: 'Clarity of expression, tone, vocabulary, and active listening.',
      icon: 'MessageCircle',
    },
    {
      id: 'hl-4',
      title: 'Student-Focused Approach',
      description: 'Guidance shaped around each learner’s comfort and goals.',
      icon: 'Target',
    },
  ],
  about: {
    heading: 'Where English Learning Meets Confidence.',
    description:
      'At The English Junction, we believe that effective communication can open new opportunities. Our learning experience focuses on practical language development, confident speaking and real-world communication.',
    secondaryText:
      'Located in Zone-2, Maharana Pratap Nagar, Bhopal, the academy provides a welcoming environment for students, job seekers, and working professionals who want to speak clearly and naturally in everyday, academic, and workplace settings.',
    ctaLabel: 'Enquire About Programs',
    ctaHref: '#enquiry',
    imageUrl: IMG_ABOUT,
    imageAlt: 'Mentor leading a small interactive English communication session',
    frameBadgeTitle: 'M.P. Nagar, Bhopal',
    frameBadgeText: 'Zone-2 · Next to Sharma Vishnu (verify before publishing)',
    philosophyHeading: 'Our Learning Philosophy',
    philosophyCards: [
      {
        id: 'ph-1',
        number: '01',
        title: 'Learn',
        description:
          'Understand practical sentence structures, everyday vocabulary, and natural phrasing used in real conversations.',
      },
      {
        id: 'ph-2',
        number: '02',
        title: 'Practice',
        description:
          'Apply what you learn immediately through guided dialogues, group activities, and constructive feedback.',
      },
      {
        id: 'ph-3',
        number: '03',
        title: 'Communicate',
        description:
          'Step into classrooms, interviews, meetings, and social spaces with clarity, composure, and confidence.',
      },
    ],
  },
  coursesHeading: 'Find Your Path to Better Communication.',
  coursesSubheading:
    'These are suggested course categories ready for owner approval. Edit, publish, or add courses anytime from the footer website editor.',
  courses: [
    {
      id: 'course-spoken-english',
      title: 'Spoken English',
      category: 'Speaking',
      imageUrl: IMG_SPOKEN,
      shortDescription:
        'Build fluency for daily conversations, social interactions, and natural spoken expression.',
      fullDescription:
        'Designed for learners who understand English but hesitate while speaking. Sessions focus on thinking in English, sentence fluency, pronunciation clarity, and everyday real-life dialogues.',
      objectives: [
        'Reduce hesitation during everyday conversations',
        'Expand active vocabulary for daily situations',
        'Improve pronunciation, rhythm, and clarity',
        'Practice listening and responding naturally',
      ],
      duration: 'To be confirmed',
      level: 'Beginner to Intermediate',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Daily speaking drills', 'Role-play scenarios', 'Guided feedback'],
      ctaText: 'Enquire About Spoken English',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-english-grammar',
      title: 'English Grammar',
      category: 'Foundation',
      imageUrl: IMG_ABOUT,
      shortDescription:
        'Strengthen core grammar fundamentals with practical examples you can use immediately.',
      fullDescription:
        'A structured approach to tenses, prepositions, sentence construction, and common error correction—taught through speaking and writing exercises rather than abstract theory.',
      objectives: [
        'Build accuracy in tenses and sentence structure',
        'Identify and correct frequent speaking mistakes',
        'Write clearer messages, notes, and paragraphs',
        'Bridge grammar knowledge with confident speech',
      ],
      duration: 'To be confirmed',
      level: 'Foundation / All Levels',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Practical usage focus', 'Error-correction workshops', 'Interactive worksheets'],
      ctaText: 'Enquire About Grammar',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-personality-dev',
      title: 'Personality Development',
      category: 'Confidence',
      imageUrl: IMG_ALT_SPEAKING,
      shortDescription:
        'Refine body language, posture, etiquette, and self-presentation for academic and career growth.',
      fullDescription:
        'Focused on helping learners carry themselves with poise and authenticity. Topics cover first impressions, active listening, conversational etiquette, self-confidence, and professional presence.',
      objectives: [
        'Develop confident posture and expressive body language',
        'Practice professional and social etiquette',
        'Build self-awareness and composure in new groups',
        'Communicate ideas politely and assertively',
      ],
      duration: 'To be confirmed',
      level: 'All Levels',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Body language practice', 'Confidence activities', 'Personal feedback'],
      ctaText: 'Enquire About Personality Dev',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-public-speaking',
      title: 'Public Speaking',
      category: 'Speaking',
      imageUrl: IMG_PUBLIC_SPEAKING,
      shortDescription:
        'Overcome stage fear and deliver structured, engaging presentations to any audience.',
      fullDescription:
        'Practice organizing thoughts quickly, opening with impact, modulating your voice, and holding audience attention through regular podium and peer-presentation sessions.',
      objectives: [
        'Manage stage nervousness with structured preparation',
        'Structure speeches with clear openings and closings',
        'Use voice modulation, pauses, and eye contact',
        'Deliver impromptu and prepared talks smoothly',
      ],
      duration: 'To be confirmed',
      level: 'Intermediate to Advanced',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Podium practice', 'Impromptu speaking', 'Peer review circles'],
      ctaText: 'Enquire About Public Speaking',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-ielts',
      title: 'IELTS Preparation',
      category: 'Exam Prep',
      imageUrl: '',
      shortDescription:
        'Suggested category for Listening, Reading, Writing, and Speaking exam readiness.',
      fullDescription:
        'Confirm availability with The English Junction before enrolling. Structured preparation focuses on understanding exam formats, timed practice, coherent essay structuring, and speaking interview readiness.',
      objectives: [
        'Understand test structure across all four modules',
        'Practice structured Writing Task responses',
        'Build fluency and coherence for Speaking interviews',
        'Strengthen skimming, scanning, and listening focus',
      ],
      duration: 'To be confirmed',
      level: 'Intermediate to Advanced',
      batchAvailability: 'Confirm availability',
      fees: '',
      highlights: ['Four-module orientation', 'Speaking mock prompts', 'Structured feedback'],
      ctaText: 'Enquire About IELTS',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-interview-prep',
      title: 'Interview Preparation',
      category: 'Career',
      imageUrl: IMG_INTERVIEW,
      shortDescription:
        'Prepare clear, confident answers for campus placements, corporate roles, and panel interviews.',
      fullDescription:
        'Hands-on mock interview practice covering introductions, behavioral questions, project explanations, calm pacing, and professional follow-up communication.',
      objectives: [
        'Craft a clear and natural self-introduction',
        'Answer behavioral and situational questions clearly',
        'Project calm confidence under panel questioning',
        'Improve tone, phrasing, and closing questions',
      ],
      duration: 'To be confirmed',
      level: 'Job Seekers & Students',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Mock interview practice', 'Self-introduction coaching', 'Answer structuring'],
      ctaText: 'Enquire About Interview Prep',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-group-discussion',
      title: 'Group Discussion',
      category: 'Career',
      imageUrl: IMG_DISCUSSION,
      shortDescription:
        'Master respectful participation, structured viewpoints, and leadership in group discussions.',
      fullDescription:
        'Ideal for students preparing for college admissions and placement rounds. Learners practice entering discussions smoothly, supporting ideas with clarity, and summarizing effectively.',
      objectives: [
        'Initiate and contribute logically in group settings',
        'Listen actively and build on peer perspectives',
        'Disagree politely without interrupting',
        'Conclude discussions with crisp summaries',
      ],
      duration: 'To be confirmed',
      level: 'Intermediate',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Moderated GD rounds', 'Topic brainstorming', 'Evaluation notes'],
      ctaText: 'Enquire About Group Discussion',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-corporate-comm',
      title: 'Corporate Communication',
      category: 'Career',
      imageUrl: IMG_ALT_INTERVIEW,
      shortDescription:
        'Communicate professionally in meetings, emails, client calls, and workplace collaborations.',
      fullDescription:
        'Tailored for working professionals seeking polished written and spoken workplace English—covering concise emails, meeting participation, status updates, and cross-team clarity.',
      objectives: [
        'Write clear, polite, and structured business emails',
        'Present updates concisely in team meetings',
        'Handle client and stakeholder conversations calmly',
        'Adopt clear workplace phrasing and etiquette',
      ],
      duration: 'To be confirmed',
      level: 'Working Professionals',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Email clarity practice', 'Meeting role plays', 'Presentation polish'],
      ctaText: 'Enquire About Corporate Comm',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-comm-skills',
      title: 'Communication Skills',
      category: 'Speaking',
      imageUrl: '',
      shortDescription:
        'Holistic development of speaking, listening, articulation, and interpersonal clarity.',
      fullDescription:
        'A balanced program focused on how ideas are formed, delivered, and received across everyday, academic, and professional conversations.',
      objectives: [
        'Organize thoughts clearly before speaking',
        'Strengthen active listening and empathy',
        'Avoid filler words and hesitant phrasing',
        'Adapt tone appropriately for different listeners',
      ],
      duration: 'To be confirmed',
      level: 'All Levels',
      batchAvailability: 'Enquire for current batches',
      fees: '',
      highlights: ['Articulation exercises', 'Listening drills', 'Real-world prompts'],
      ctaText: 'Enquire About Comm Skills',
      published: true,
      isSuggestedPlaceholder: true,
    },
    {
      id: 'course-kids-english',
      title: "Kids' English Learning",
      category: 'Young Learners',
      imageUrl: '',
      shortDescription:
        'Encouraging, activity-based English practice designed to nurture early speaking confidence.',
      fullDescription:
        'Suggested category for school-age learners. Uses storytelling, reading aloud, vocabulary games, and supportive interaction to make English enjoyable and approachable.',
      objectives: [
        'Build comfort reading and speaking aloud',
        'Expand everyday vocabulary through stories and activities',
        'Develop clear sentence habits early',
        'Encourage joyful classroom participation',
      ],
      duration: 'To be confirmed',
      level: 'School Learners',
      batchAvailability: 'Confirm availability',
      fees: '',
      highlights: ['Activity-led learning', 'Storytelling practice', 'Supportive guidance'],
      ctaText: "Enquire About Kids' English",
      published: true,
      isSuggestedPlaceholder: true,
    },
  ],
  whyChooseHeading: 'Your Growth. Our Focus.',
  whyChooseSubheading:
    'A calm, encouraging learning space built around consistent speaking practice and individual progress.',
  features: [
    {
      id: 'feat-1',
      title: 'Practical Learning Approach',
      description: 'Every concept moves quickly from explanation to spoken application in everyday contexts.',
      icon: 'Layers',
    },
    {
      id: 'feat-2',
      title: 'Interactive Classroom Sessions',
      description: 'Engaging conversations, partner dialogues, and group tasks keep every learner participating.',
      icon: 'Users',
    },
    {
      id: 'feat-3',
      title: 'Confidence Development',
      description: 'Build comfort speaking out loud in a respectful, judgment-free setting.',
      icon: 'ShieldCheck',
    },
    {
      id: 'feat-4',
      title: 'Communication Practice',
      description: 'Structured speaking exercises strengthen fluency, tone, clarity, and articulation.',
      icon: 'Mic',
    },
    {
      id: 'feat-5',
      title: 'Supportive Learning Environment',
      description: 'Encouraging peers and attentive facilitation help learners progress at a steady pace.',
      icon: 'HeartHandshake',
    },
    {
      id: 'feat-6',
      title: 'Student-Focused Guidance',
      description: 'Actionable feedback focused on real goals—academics, interviews, or daily fluency.',
      icon: 'Compass',
    },
  ],
  learningExperience: {
    heading: 'Learning That Goes Beyond Textbooks.',
    subheading:
      'True fluency comes from using English actively in rooms that mirror real conversations, discussions, and presentations.',
    featuredImageUrl: IMG_DISCUSSION,
    featuredImageAlt: 'Roundtable group discussion session at The English Junction',
    activities: [
      {
        id: 'act-1',
        title: 'Speaking Practice',
        description: 'Daily warm-up conversations and topic sprints to build natural flow.',
        imageUrl: IMG_SPOKEN,
        altText: 'Pair speaking practice over notebooks',
      },
      {
        id: 'act-2',
        title: 'Group Discussions',
        description: 'Moderated roundtables focused on reasoning, listening, and turn-taking.',
        imageUrl: IMG_DISCUSSION,
        altText: 'Students in an energetic group discussion',
      },
      {
        id: 'act-3',
        title: 'Public Speaking Activities',
        description: 'Short prepared and impromptu talks with encouraging peer feedback.',
        imageUrl: IMG_PUBLIC_SPEAKING,
        altText: 'Learner delivering a presentation',
      },
      {
        id: 'act-4',
        title: 'Interview Practice',
        description: 'Realistic mock Q&A sessions to polish clarity, structure, and composure.',
        imageUrl: IMG_INTERVIEW,
        altText: 'Mock job interview coaching session',
      },
      {
        id: 'act-5',
        title: 'Classroom Interactions',
        description: 'Collaborative partner prompts that turn passive vocabulary into active speech.',
        imageUrl: IMG_HERO,
        altText: 'Interactive seminar circle',
      },
      {
        id: 'act-6',
        title: 'Communication Exercises',
        description: 'Pronunciation, active listening, and tone exercises tailored to real life.',
        imageUrl: IMG_ABOUT,
        altText: 'Mentor facilitating communication exercise',
      },
    ],
  },
  scheduleHeading: 'Find a Batch That Fits Your Schedule.',
  scheduleSubheading:
    'Live batch timings are confirmed directly by the institute. The entries below are editable placeholders until official timings are published.',
  scheduleNotice:
    'Placeholder timetable — please confirm exact batch timings and seat availability on WhatsApp or phone before visiting.',
  schedules: [
    {
      id: 'sch-1',
      day: 'Monday',
      courseTitle: 'Spoken English',
      batchName: 'Morning Slot (To be confirmed)',
      startTime: 'TBD',
      endTime: 'TBD',
      level: 'Beginner to Intermediate',
      availability: 'Upcoming',
      isPlaceholder: true,
    },
    {
      id: 'sch-2',
      day: 'Tuesday',
      courseTitle: 'Public Speaking',
      batchName: 'Afternoon Slot (To be confirmed)',
      startTime: 'TBD',
      endTime: 'TBD',
      level: 'Intermediate',
      availability: 'Upcoming',
      isPlaceholder: true,
    },
    {
      id: 'sch-3',
      day: 'Wednesday',
      courseTitle: 'Interview Preparation',
      batchName: 'Evening Slot (To be confirmed)',
      startTime: 'TBD',
      endTime: 'TBD',
      level: 'Job Seekers & Students',
      availability: 'Upcoming',
      isPlaceholder: true,
    },
    {
      id: 'sch-4',
      day: 'Thursday',
      courseTitle: 'Group Discussion',
      batchName: 'Evening Slot (To be confirmed)',
      startTime: 'TBD',
      endTime: 'TBD',
      level: 'All Levels',
      availability: 'Upcoming',
      isPlaceholder: true,
    },
    {
      id: 'sch-5',
      day: 'Friday',
      courseTitle: 'Personality Development',
      batchName: 'Afternoon Slot (To be confirmed)',
      startTime: 'TBD',
      endTime: 'TBD',
      level: 'All Levels',
      availability: 'Upcoming',
      isPlaceholder: true,
    },
    {
      id: 'sch-6',
      day: 'Saturday',
      courseTitle: 'Communication Skills',
      batchName: 'Weekend Workshop (To be confirmed)',
      startTime: 'TBD',
      endTime: 'TBD',
      level: 'All Levels',
      availability: 'Upcoming',
      isPlaceholder: true,
    },
  ],
  galleryHeading: 'A Glimpse Into Our Learning Community.',
  gallerySubheading:
    'Replace these sample visuals with authentic photographs of classrooms, events, and student activities from the footer website editor.',
  gallery: [
    {
      id: 'gal-1',
      imageUrl: IMG_HERO,
      altText: 'Interactive English speaking circle in bright classroom',
      caption: 'Interactive speaking circle (sample visual — replace in editor)',
      category: 'Classroom',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-2',
      imageUrl: IMG_ABOUT,
      altText: 'Small-group coaching session with mentor',
      caption: 'Guided communication session (sample visual)',
      category: 'Sessions',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-3',
      imageUrl: IMG_PUBLIC_SPEAKING,
      altText: 'Student presenting during public speaking workshop',
      caption: 'Public speaking workshop (sample visual)',
      category: 'Activities',
      focalPoint: 'top',
      published: true,
    },
    {
      id: 'gal-4',
      imageUrl: IMG_DISCUSSION,
      altText: 'Roundtable group discussion around oak table',
      caption: 'Roundtable group discussion (sample visual)',
      category: 'Events',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-5',
      imageUrl: IMG_SPOKEN,
      altText: 'Pair conversation exercise with notebooks',
      caption: 'Pair conversation practice (sample visual)',
      category: 'Sessions',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-6',
      imageUrl: IMG_INTERVIEW,
      altText: 'One-on-one mock interview coaching',
      caption: 'Mock interview readiness (sample visual)',
      category: 'Institute',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-7',
      imageUrl: IMG_ALT_HERO,
      altText: 'Evening speaking batch discussion circle',
      caption: 'Evening conversation circle (sample visual)',
      category: 'Classroom',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-8',
      imageUrl: IMG_ALT_ABOUT,
      altText: 'Mentor guidance session inside studio room',
      caption: 'Small-group mentoring studio (sample visual)',
      category: 'Sessions',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-9',
      imageUrl: IMG_ALT_SPOKEN,
      altText: 'Focused English writing and speaking desk practice',
      caption: 'Practical sentence exercises (sample visual)',
      category: 'Sessions',
      focalPoint: 'center',
      published: true,
    },
    {
      id: 'gal-10',
      imageUrl: IMG_ALT_DISCUSSION,
      altText: 'Peer collaboration and reasoning workshop',
      caption: 'Reasoning & GD workshop (sample visual)',
      category: 'Events',
      focalPoint: 'center',
      published: true,
    },
  ],
  testimonialsHeading: 'Real Confidence. Real Voices.',
  testimonialsSubheading:
    'See how learners build speaking fluency, interview poise, and everyday confidence. Replace these sample placeholders anytime with verified student stories inside the Website Editor.',
  testimonialsEmptyNote:
    'No student reviews are published yet. Open the footer Website Editor to add genuine testimonials and optional photos.',
  testimonials: [
    {
      id: 'tm-1',
      studentName: 'Aarav Sharma (Sample)',
      reviewText:
        'Before joining, I understood English well but paused to translate Hindi in my head. Daily speaking circles and gentle corrections helped me start speaking naturally without fear.',
      photoUrl: '',
      courseName: 'Spoken English',
      rating: 5,
      published: true,
    },
    {
      id: 'tm-2',
      studentName: 'Priya Verma (Sample)',
      reviewText:
        'The mock interview rounds and HR feedback made a huge difference before my campus placements. I learned how to structure my introduction clearly and stay calm during panel questions.',
      photoUrl: '',
      courseName: 'Interview Preparation',
      rating: 5,
      published: true,
    },
    {
      id: 'tm-3',
      studentName: 'Rohan Tiwari (Sample)',
      reviewText:
        'I used to hesitate whenever it was my turn to speak in group discussions. Practicing turn-taking, active listening, and confident openings changed how I participate in class.',
      photoUrl: '',
      courseName: 'Group Discussion',
      rating: 5,
      published: true,
    },
    {
      id: 'tm-4',
      studentName: 'Ananya Patel (Sample)',
      reviewText:
        'Grammar finally feels practical instead of memorizing rules from a textbook. Every lesson connects straight to real conversations, emails, and everyday workplace sentences.',
      photoUrl: '',
      courseName: 'English Grammar',
      rating: 5,
      published: true,
    },
    {
      id: 'tm-5',
      studentName: 'Karan Rajput (Sample)',
      reviewText:
        'My biggest takeaway was stage confidence. Short presentation activities every week helped me stop rushing my words and connect clearly with the audience.',
      photoUrl: '',
      courseName: 'Public Speaking',
      rating: 5,
      published: true,
    },
    {
      id: 'tm-6',
      studentName: 'Sneha Joshi (Sample)',
      reviewText:
        'The supportive atmosphere makes it easy to ask questions and improve at your own pace. From body language to polite phrasing, every session feels genuinely useful.',
      photoUrl: '',
      courseName: 'Personality Development',
      rating: 5,
      published: true,
    },
  ],
  instagram: {
    heading: 'Connect With Our Learning Community.',
    subheading:
      'Follow @the__englishjunction_bhopal on Instagram for updates, institute moments, and speaking tips.',
    handle: '@the__englishjunction_bhopal',
    profileUrl: 'https://www.instagram.com/the__englishjunction_bhopal/',
    followButtonLabel: 'Follow on Instagram',
    showcaseNote:
      'These frames display replaceable institute visuals. Upload actual Instagram photographs anytime inside the Website Editor — no fabricated posts are shown.',
    postImages: [
      {
        id: 'ig-1',
        imageUrl: IMG_HERO,
        altText: 'Academy classroom session preview',
        caption: 'Add verified Instagram post visual',
        category: 'Institute',
        focalPoint: 'center',
        published: true,
      },
      {
        id: 'ig-2',
        imageUrl: IMG_PUBLIC_SPEAKING,
        altText: 'Public speaking session preview',
        caption: 'Add verified Instagram post visual',
        category: 'Activities',
        focalPoint: 'top',
        published: true,
      },
      {
        id: 'ig-3',
        imageUrl: IMG_SPOKEN,
        altText: 'Conversation practice preview',
        caption: 'Add verified Instagram post visual',
        category: 'Sessions',
        focalPoint: 'center',
        published: true,
      },
      {
        id: 'ig-4',
        imageUrl: IMG_DISCUSSION,
        altText: 'Group discussion preview',
        caption: 'Add verified Instagram post visual',
        category: 'Events',
        focalPoint: 'center',
        published: true,
      },
    ],
  },
  enquiry: {
    heading: 'Your English Learning Journey Starts Here.',
    subheading:
      'Have questions about our courses or batches? Connect with The English Junction and take the first step towards confident communication.',
    submitLabel: 'Send Enquiry on WhatsApp',
    callLabel: 'Call Now',
    privacyNotice:
      'Your enquiry details are formatted locally into a WhatsApp message so you stay in control. We do not store personal form submissions on our server.',
    confirmationNote:
      'WhatsApp link prepared. Please review and press Send inside WhatsApp to deliver your enquiry to The English Junction.',
  },
  contact: {
    heading: 'Visit The English Junction.',
    instituteName: 'THE ENGLISH JUNCTION',
    address:
      '1st Floor, 128/07, Next to Sharma Vishnu,\nZone-2, Maharana Pratap Nagar,\nBhopal, Madhya Pradesh – 462011.',
    phone: '09111022119',
    whatsapp: '919111022119',
    instagramUrl: 'https://www.instagram.com/the__englishjunction_bhopal/',
    instagramHandle: '@the__englishjunction_bhopal',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=The+English+Junction+Zone-2+MP+Nagar+Bhopal+462011',
    googleBusinessUrl: 'https://share.google/CWvCQGXnkqI1R1VTn',
    businessHours: 'Timings to be confirmed by institute (Monday – Saturday)',
    email: '',
    verificationNotice:
      'Address listed as a starting reference — please verify final floor/building details with the institute before publishing.',
    lat: 23.2332,
    lng: 77.4343,
  },
  faqHeading: 'Frequently Asked Questions.',
  faqSubheading:
    'Key questions for prospective learners. Edit answers directly inside the Website Editor once institute details are finalized.',
  faqs: [
    {
      id: 'faq-1',
      question: 'Which English courses are available?',
      answer:
        'Suggested categories shown on this website include Spoken English, Grammar, Personality Development, Public Speaking, Interview Preparation, Group Discussion, Corporate Communication, Communication Skills, IELTS Preparation, and Kids’ English. Please message us on WhatsApp to confirm currently active programs.',
      published: true,
    },
    {
      id: 'faq-2',
      question: 'How can I join a batch?',
      answer:
        'Fill in the enquiry form on this page to send your details directly on WhatsApp, or call 09111022119. You can also visit the institute in M.P. Nagar, Zone-2, Bhopal after confirming timings.',
      published: true,
    },
    {
      id: 'faq-3',
      question: 'Are practical speaking sessions included?',
      answer:
        'Yes, our learning philosophy centers on Learn, Practice, and Communicate—emphasizing interactive conversation, group discussions, and speaking practice. Confirm exact session formats for your chosen batch with the institute.',
      published: true,
    },
    {
      id: 'faq-4',
      question: 'How can I enquire about fees?',
      answer:
        'Fee details are shared directly by the institute based on the selected program and batch duration. Send a quick WhatsApp message or call 09111022119 for up-to-date fee information.',
      published: true,
    },
    {
      id: 'faq-5',
      question: 'Where is The English Junction located?',
      answer:
        'Starting reference address: 1st Floor, 128/07, Next to Sharma Vishnu, Zone-2, Maharana Pratap Nagar, Bhopal, Madhya Pradesh – 462011. Please verify exact directions before visiting.',
      published: true,
    },
    {
      id: 'faq-6',
      question: 'How can I contact the institute?',
      answer:
        'You can call 09111022119, message us on WhatsApp at 919111022119, or connect via Instagram at @the__englishjunction_bhopal.',
      published: true,
    },
    {
      id: 'faq-7',
      question: 'What are the batch timings?',
      answer:
        'Exact batch schedules are confirmed directly by the institute. Check the Schedule section for placeholder slots and contact us via WhatsApp to confirm current availability.',
      published: true,
    },
  ],
  finalCta: {
    headline: 'Your Voice Deserves to Be Heard.',
    supportingText:
      'Start building your English communication skills and confidence today at The English Junction, M.P. Nagar, Bhopal.',
    primaryLabel: 'Enquire Now',
    secondaryLabel: 'Contact Us',
  },
  footer: {
    description:
      'Practical English language training and communication academy in M.P. Nagar, Bhopal—focused on real speaking, personality, and lasting confidence.',
    copyrightText: 'The English Junction, Bhopal. All rights reserved.',
    editTriggerLabel: '✦ Edit Website',
  },
  seo: {
    pageTitle: 'The English Junction – Spoken English Classes in MP Nagar Bhopal',
    metaDescription:
      'Speak English with confidence at The English Junction in M.P. Nagar, Bhopal. Explore practical courses, interactive speaking sessions, flexible schedules, and direct WhatsApp enquiry.',
    keywords:
      'Spoken English Classes in MP Nagar Bhopal, English Speaking Classes in Bhopal, English Language Institute in Bhopal, English Communication Classes, Public Speaking Classes in Bhopal, Personality Development Classes, IELTS Preparation in Bhopal, Interview Preparation in Bhopal',
    ogTitle: 'The English Junction – Spoken English Classes in MP Nagar Bhopal',
    ogDescription:
      'Practical English communication, confidence building, public speaking, and interview preparation in M.P. Nagar, Bhopal.',
    ogImageUrl: IMG_HERO,
  },
  updatedAt: new Date().toISOString(),
};

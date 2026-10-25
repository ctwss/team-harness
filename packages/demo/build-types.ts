/**
 * Build catalog data derived from the local Manus Studio compiled bundle.
 * Source evidence (Forma run 8ee5bbc3): f15a7d68 inline catalog panel `tS8`
 * with `data-home-template-panel`; 1c35c840 `getBuildGroups`; edb537bf website
 * template strip; 7ada2f8c Explore ideas / PromptCard. Group order, labels,
 * template names, preview variants and idea prompts are copied from source.
 * Local adaptations: only the website feature panel was collected, so other
 * targets have no invented template panel; six preview WebPs are copied
 * (website/chatbot/mobile/desktop/widget/chrome), the rest use the source icon
 * fallback. Mobile Studio-only eligibility and non-website full prompts remain
 * UNKNOWN and are not claimed here.
 */
import {text,type Word} from './i18n'

export interface BuildTypeDefinition {
  id: string
  label: Word
  importable: boolean
  /** Source renders this badge outside the desktop app. */
  studioOnly?: boolean
  /** Original light-theme WebP copied from the reference media directory. */
  preview?: string
  /** Original dark-theme WebP paired with the same source build type. */
  previewDark?: string
}

export interface WebsiteTemplateIdea {
  labelKey: Word
  title: string
  prompt: string
}

export interface WebsiteTemplate {
  labelKey: Word
  name: string
  preview: 'ecommerce' | 'landing' | 'dashboard' | 'profile'
  ideas: WebsiteTemplateIdea[]
}

export const buildTypes: BuildTypeDefinition[] = [
  {id: 'website', label: 'buildTypeWebsite', importable: true, preview: 'websiteLight.webp', previewDark: 'websiteDark.webp'},
  {id: 'chatbot', label: 'buildTypeChatbot', importable: false, preview: 'chatbotLight.webp', previewDark: 'chatbotDark.webp'},
  {id: 'desktopApp', label: 'buildTypeDesktopApp', importable: false, preview: 'desktopAppLight.webp', previewDark: 'desktopAppDark.webp', studioOnly: true},
  {id: 'desktopWidget', label: 'buildTypeDesktopWidget', importable: false, preview: 'desktopWidgetLight.webp', previewDark: 'desktopWidgetDark.webp', studioOnly: true},
  {id: 'mobileApp', label: 'buildTypeMobileApp', importable: false, preview: 'mobileAppLight.webp', previewDark: 'mobileAppDark.webp'},
  {id: 'chromeExtension', label: 'buildTypeChrome', importable: false, preview: 'chromeExtensionLight.webp', previewDark: 'chromeExtensionDark.webp', studioOnly: true},
  {id: 'safariExtension', label: 'buildTypeSafari', importable: false, preview: 'safariExtensionLight.webp', previewDark: 'safariExtensionDark.webp', studioOnly: true},
  {id: 'game', label: 'buildTypeGame', importable: false, preview: 'gameLight.webp', previewDark: 'gameDark.webp'},
  {id: 'automation', label: 'buildTypeAutomation', importable: false, preview: 'automationLight.webp', previewDark: 'automationDark.webp'},
  {id: 'notebook', label: 'buildTypeNotebook', importable: false, preview: 'notebookLight.webp', previewDark: 'notebookDark.webp'},
]

/** Source `getBuildGroups` order: Website, Service, Application, Game, Other. */
export const websiteTemplates: WebsiteTemplate[] = [
  {
    "name": "E-commerce",
    "labelKey": "buildTemplateEcommerce",
    "preview": "ecommerce",
    "ideas": [
      {
        "title": "Build DIY online fashion store",
        "labelKey": "buildIdeaFashionStore",
        "prompt": "Build an online store for our DTC fashion brand 'CrochetEra.' Purpose: showcase collections and drive product purchases. Core Features: Hero with featured collection banner; Product grid with filters (size, color, category); Product detail pages with gallery + add-to-cart; Recommended items carousel; Footer with store policies. Visual Vibes: Soft gradients, modern. Colors: cream, soft shadows."
      },
      {
        "title": "Build digital products marketplace",
        "labelKey": "buildIdeaDigitalMarket",
        "prompt": "Build a digital products marketplace called 'PixelShelf.' Purpose: sell digital assets like templates, design resources, and business tools. Core Features: Hero with marketplace tagline and search bar; Product grid with category filters; Product detail page with preview + instant download; Creator spotlight carousel. Visual Vibes: Creative and vibrant. Colors: purple, cyan, white."
      },
      {
        "title": "Build subscription box service website",
        "labelKey": "buildIdeaSubscriptionBox",
        "prompt": "Build a subscription box service website called 'PeanutCrate.' Purpose: convert visitors into monthly subscription customers. Core Features: Hero with subscription value proposition + CTA; 'How it works' 3-step grid; Box preview carousel; Pricing tiers with monthly/annual toggle. Visual Vibes: Friendly, playful, warm. Colors: sunshine yellow, coral, sand beige."
      }
    ]
  },
  {
    "name": "Landing Page",
    "labelKey": "buildTemplateLanding",
    "preview": "landing",
    "ideas": [
      {
        "title": "Product launch page",
        "labelKey": "buildIdeaProductLaunch",
        "prompt": "Build a product launch landing page for our new AI writing assistant called \"QuillSpark.\" Purpose: announce the launch, highlight key benefits, and drive early-access signups. Core Features: Hero section with headline, subtext, and early-access signup form; Features grid (3 highlight cards); Product teaser section with image mock placeholder; Testimonial carousel with 3 sample quotes; Footer with social links. Visual Vibes: Minimal, soft gradients, rounded corners. Colors: lavender, cream, midnight blue."
      },
      {
        "title": "Event registration landing page",
        "labelKey": "buildIdeaEventLanding",
        "prompt": "Build a landing page for our live online event \"Future of Creative AI Summit.\" Purpose: explain the event, highlight speakers, and collect registrations. Core Features: Hero with event title, date/time, and \"Register Now\" form; Speakers section (3 profiles with names + roles); Agenda preview (timeline list); Testimonials from past attendees; Footer with contact + FAQ links. Visual Vibes: Minimal, soft gradients, rounded corners. Colors: lavender, cream, midnight blue."
      },
      {
        "title": "Newsletter signup landing page",
        "labelKey": "buildIdeaNewsletter",
        "prompt": "Build a newsletter signup landing page for our weekly industry insights newsletter \"Signal Weekly.\" Purpose: convert visitors into subscribers with sample issues and lead magnet teasers. Core Features: Hero with headline + subtext + email signup field; \"What You'll Get\" 3-card value proposition grid; Sample newsletter preview section (mock article cards); Testimonial carousel (3 quotes from subscribers); Footer with archive + social links. Visual Vibes: Minimal, soft gradients, rounded corners. Colors: lavender, cream, midnight blue."
      }
    ]
  },
  {
    "name": "Dashboard",
    "labelKey": "buildTemplateDashboard",
    "preview": "dashboard",
    "ideas": [
      {
        "title": "Analytics dashboard",
        "labelKey": "buildIdeaAnalyticsDashboard",
        "prompt": "Build an analytics dashboard for our SaaS tool 'MetricFlow.' Purpose: show KPIs and charts in a clean, glanceable layout. Core Features: KPI cards (Revenue, Active Users, Conversions); Line chart + bar chart sections; Filter bar (date range, segment); Data table of recent activity; Sidebar navigation. Visual Vibes: Minimal, rounded corners. Colors: white and pastel colours."
      },
      {
        "title": "Project management dashboard",
        "labelKey": "buildIdeaProjectDashboard",
        "prompt": "Build a project management dashboard for our team workspace 'TaskHarbor.' Purpose: track tasks, view team progress, and manage deadlines. Core Features: Kanban board (To Do / In Progress / Done); Team panel with avatars and roles; Task detail modal; Calendar or timeline section; Sidebar with project navigation. Visual Vibes: Minimal, soft gradients, rounded corners."
      },
      {
        "title": "Sales tracking dashboard",
        "labelKey": "buildIdeaSalesDashboard",
        "prompt": "Build a sales tracking dashboard for our CRM 'PipelinePro.' Purpose: visualize revenue trends, deals in progress, and rep performance. Core Features: KPI cards (Monthly Revenue, Win Rate, Deals Closed); Charts: sales funnel + revenue over time; Table of active deals with statuses; Rep leaderboard; Sidebar for navigation. Visual Vibes: Minimal, soft gradients, rounded corners."
      }
    ]
  },
  {
    "name": "Portfolio",
    "labelKey": "buildTemplatePortfolio",
    "preview": "profile",
    "ideas": [
      {
        "title": "Product designer portfolio website",
        "labelKey": "buildIdeaDesignerPortfolio",
        "prompt": "Build a portfolio website for a product designer named 'Ava Lin.' Purpose: showcase projects, design philosophy, and contact info. Core Features: Hero with name, role, and tagline; Project grid (3 featured projects); Case study preview cards; Testimonial carousel from collaborators; Footer with contact + socials. Visual Vibes: Minimal, dark. Colors: black, cool tone dark purple and navy."
      },
      {
        "title": "Photographer showcase portfolio page",
        "labelKey": "buildIdeaPhotographerPortfolio",
        "prompt": "Build a portfolio page for a commercial photographer named 'Jasper Hale.' Purpose: showcase gallery images and promote booking requests for corporate events, product shoots, and headshots. Core Features: Hero with portrait + tagline; Masonry photo gallery with category filter (Corporate, Product, Editorial); Testimonials from business clients; Footer with booking form link. Visual Vibes: Minimal, soft gradients. Colors: pastel green, warm yellow."
      },
      {
        "title": "Build content creator profile page",
        "labelKey": "buildIdeaCreatorProfile",
        "prompt": "Build a personal profile page for a content creator and brand ambassador named 'Mira Vox.' Purpose: highlight video content, podcast episodes, brand partnerships, and social links. Core Features: Hero with avatar, name, and creator tagline; Featured content section (videos/podcasts); Brand partnership showcase; Newsletter signup block; Footer with all social profiles. Visual Vibes: Minimal, soft gradients, rounded corners."
      }
    ]
  },
  {
    "name": "Corporate",
    "labelKey": "buildTemplateCorporate",
    "preview": "profile",
    "ideas": [
      {
        "title": "Build tech company website",
        "labelKey": "buildIdeaTechCompany",
        "prompt": "Build a tech company website called 'NovaTech Systems.' Purpose: showcase products, thought leadership, and enterprise credibility. Core Features: Product overview with interactive comparison; Case study carousel with expandable modals; Multi-author insights/blog hub; Investor & press center with downloadable reports; Global search. Visual Vibes: Sleek enterprise tech aesthetic. Colors: cobalt blue, charcoal, silver."
      },
      {
        "title": "Build law firm website",
        "labelKey": "buildIdeaLawFirm",
        "prompt": "Build a law firm website called 'Evergreen Legal Partners.' Purpose: establish credibility, showcase expertise, and drive consultation requests. Core Features: Attorney directory with filters; Attorney profile pages with publications and credentials; Knowledge center with legal guides; Multi-step consultation request form; Compliance-ready footer. Visual Vibes: Authoritative, refined. Colors: navy, ivory, dark green."
      },
      {
        "title": "Build consulting agency website",
        "labelKey": "buildIdeaConsultingAgency",
        "prompt": "Build a consulting agency website called 'Stratify Consulting.' Purpose: highlight expertise, showcase client results, and attract enterprise leads. Core Features: Dynamic services breakdown with interactive diagrams; Client results dashboard (KPIs, before/after metrics); Case study explorer with filters; Multi-step lead qualification form; Insights hub with analyst reports. Visual Vibes: Premium, polished. Colors: deep purple, champagne gold, graphite."
      }
    ]
  }
]

export type BuildType = (typeof buildTypes)[number]['id']
export const buildTypeLabel = (id: BuildType) => text(buildTypes.find(item => item.id === id)!.label)

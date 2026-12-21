import { collection, config, fields, singleton } from '@keystatic/core';
import { ICON_NAMES } from './src/lib/icon-names';

// TODO: set to your GitHub "owner/repo" before deploying.
const GITHUB_REPO = 'aaron-southey/qualitee-cms' as const;

const iconField = fields.select({
  label: 'Icon',
  options: ICON_NAMES.map((n) => ({ label: n, value: n })),
  defaultValue: ICON_NAMES[0],
});
const multiline = (label: string, description?: string) =>
  fields.text({ label, description, multiline: true, validation: { isRequired: true } });
const required = (label: string, description?: string) =>
  fields.text({ label, description, validation: { isRequired: true } });

export default config({
  storage: import.meta.env.PROD ? { kind: 'github', repo: GITHUB_REPO } : { kind: 'local' },
  ui: {
    brand: { name: 'QUALITEE' },
    navigation: {
      Pages: ['home', 'about', 'approach', 'pricing'],
      Content: ['services', 'engagements', 'offers', 'caseStudies', 'posts', 'testimonials', 'faqs'],
      Site: ['settings'],
    },
  },
  singletons: {
    settings: singleton({
      label: 'Site settings',
      path: 'src/content/singletons/settings',
      format: { data: 'yaml' },
      schema: {
        businessName: required('Business name'),
        ownerName: required(
          'Owner name',
          'Shown as "QUALITEE is a trading name of …" until a company is registered.',
        ),
        legalName: fields.text({
          label: 'Registered company name',
          description: 'Leave blank until the company is incorporated.',
        }),
        email: required('Email'),
        phone: fields.text({
          label: 'Phone (display format)',
          description: 'Optional. Leave blank to hide.',
        }),
        whatsappNumber: fields.text({
          label: 'WhatsApp number',
          description:
            'Optional. Leave blank to hide WhatsApp everywhere. Use a business number, not a personal one, in E.164 format, e.g. +447700900000',
          validation: {
            isRequired: false,
            pattern: { regex: /^(\+[1-9]\d{6,14})?$/, message: 'Use E.164 format, e.g. +447700900000' },
          },
        }),
        whatsappPrefill: required('WhatsApp prefill message'),
        officeHours: required('Office hours'),
        responseTime: required('Response-time promise'),
        socials: fields.array(
          fields.object({
            platform: required('Platform'),
            url: fields.url({ label: 'URL', validation: { isRequired: true } }),
          }),
          { label: 'Social links', itemLabel: (p) => p.fields.platform.value },
        ),
        companyRegNo: fields.text({
          label: 'Company registration number',
          description: 'Optional. Leave blank until incorporated.',
        }),
        registeredAddress: fields.text({
          label: 'Registered office or business address',
          description: 'Optional. Shown in the footer and legal pages when set.',
        }),
        icoNumber: fields.text({ label: 'ICO registration number', description: 'Optional.' }),
        calUrl: fields.url({
          label: 'Cal.com booking URL',
          description: 'Optional. Leave blank to hide "Book a call".',
        }),
        setupMode: fields.checkbox({
          label: 'Setup mode',
          description:
            'Contact-form enquiries are saved but no emails are sent, and visitors see the setup message. Switch off once email is configured. Setup mode also applies automatically while email is not configured.',
          defaultValue: true,
        }),
        setupMessage: fields.text({
          label: 'Setup mode message',
          description: 'Shown in the thank-you pop-up after someone submits the contact form in setup mode.',
          multiline: true,
          validation: { isRequired: true },
        }),
      },
    }),
    home: singleton({
      label: 'Home page',
      path: 'src/content/singletons/home',
      format: { data: 'yaml' },
      schema: {
        hero: fields.object(
          {
            eyebrow: required('Audience line', 'Short line above the headline saying who this is for.'),
            headline: required('Headline'),
            subheadline: multiline('Subheadline'),
            primaryCta: required('Primary button'),
            secondaryCta: required('Secondary button'),
          },
          { label: 'Hero' },
        ),
        proofPoints: fields.array(fields.object({ value: required('Value'), label: required('Label') }), {
          label: 'Proof points',
          description: 'Short facts under the hero buttons. Keep to four.',
          itemLabel: (p) => `${p.fields.value.value} ${p.fields.label.value}`,
        }),
        stack: fields.array(fields.text({ label: 'Tool or language' }), {
          label: 'Tools and languages',
          description: 'Shown beside the services list on the home page.',
          itemLabel: (p) => p.value,
        }),
        valueProps: fields.array(
          fields.object({ title: required('Title'), body: multiline('Body'), icon: iconField }),
          {
            label: 'Value propositions',
            description: 'Shown as "What you can expect" in the founder section.',
            itemLabel: (p) => p.fields.title.value,
          },
        ),
        howItWorks: fields.object(
          {
            title: required('Title'),
            intro: multiline('Intro'),
            steps: fields.array(
              fields.object({
                actor: fields.select({
                  label: 'Who',
                  options: [
                    { label: 'AI agents', value: 'ai' },
                    { label: 'QA lead', value: 'human' },
                  ],
                  defaultValue: 'ai',
                }),
                title: required('Title'),
                body: multiline('Body'),
              }),
              { label: 'Steps', itemLabel: (p) => p.fields.title.value },
            ),
          },
          { label: 'How AI + expert oversight works', description: 'Shown as the review panel in the hero.' },
        ),
        foundingOffer: fields.object(
          {
            title: fields.text({ label: 'Title' }),
            body: fields.text({ label: 'Body', multiline: true }),
            button: fields.text({ label: 'Button' }),
          },
          { label: 'Founding client offer', description: 'Leave the title blank to hide this section.' },
        ),
        process: fields.array(
          fields.object({
            title: required('Title'),
            body: multiline('Body'),
            engagement: fields.relationship({
              label: 'Engagement',
              description: 'Optional. Shows the engagement and its price under this step.',
              collection: 'engagements',
            }),
          }),
          {
            label: 'Customer journey steps',
            description: 'Shown on the home page, How we work and Pricing.',
            itemLabel: (p) => p.fields.title.value,
          },
        ),
        logos: fields.array(fields.object({ name: required('Client name') }), {
          label: 'Client logos (text wordmarks, only with permission)',
          itemLabel: (p) => p.fields.name.value,
        }),
        featuredCaseStudy: fields.relationship({ label: 'Featured case study', collection: 'caseStudies' }),
        cta: fields.object(
          { title: required('Title'), body: multiline('Body'), button: required('Button') },
          { label: 'CTA band' },
        ),
      },
    }),
    about: singleton({
      label: 'About page',
      path: 'src/content/singletons/about',
      format: { data: 'yaml' },
      schema: {
        founderName: required('Founder name'),
        founderRole: required('Founder role'),
        intro: multiline('Intro'),
        story: multiline('Founder story', 'Separate paragraphs with a blank line.'),
        photo: fields.image({
          label: 'Founder photo',
          directory: 'src/assets/images/about',
          publicPath: '../../assets/images/about/',
        }),
        photoAlt: required('Photo alt text'),
        summary: multiline(
          'Short founder summary',
          'One or two sentences, used in the founder section on the home page.',
        ),
        sectors: fields.text({
          label: 'Sector background',
          description: 'Optional. Shown under the photo when set. Leave blank to hide.',
        }),
        highlights: fields.array(fields.object({ value: required('Value'), label: required('Label') }), {
          label: 'Track record highlights',
          description: 'Optional headline results. The section is hidden when this list is empty.',
          itemLabel: (p) => `${p.fields.value.value} ${p.fields.label.value}`,
        }),
        credentials: fields.array(required('Item'), {
          label: 'What I bring',
          itemLabel: (p) => p.value,
        }),
        principles: fields.array(fields.object({ title: required('Title'), body: multiline('Body') }), {
          label: 'Principles / values',
          itemLabel: (p) => p.fields.title.value,
        }),
      },
    }),
    approach: singleton({
      label: 'AI approach',
      path: 'src/content/singletons/approach',
      format: { data: 'yaml' },
      schema: {
        workflows: fields.array(
          fields.object({
            title: required('Workflow'),
            ai: multiline('What AI does'),
            engineer: multiline('What the engineer does'),
            control: multiline('Control', 'The safeguard that stops bad output reaching the client.'),
          }),
          {
            label: 'AI-assisted workflows',
            description: 'Concrete examples. The first four also appear on the home page.',
            itemLabel: (p) => p.fields.title.value,
          },
        ),
        lifecycle: fields.array(
          fields.object({ title: required('Title'), body: multiline('Body'), icon: iconField }),
          { label: 'Testing lifecycle coverage', itemLabel: (p) => p.fields.title.value },
        ),
        measures: fields.array(fields.object({ title: required('Measure'), body: multiline('Body') }), {
          label: 'Outcome measures',
          description: 'What we baseline and track. Describe measures, never claim results here.',
          itemLabel: (p) => p.fields.title.value,
        }),
      },
    }),
    pricing: singleton({
      label: 'Pricing page',
      path: 'src/content/singletons/pricing',
      format: { data: 'yaml' },
      schema: {
        intro: multiline('Intro'),
        terms: fields.array(required('Term'), { label: 'Commercial terms', itemLabel: (p) => p.value }),
      },
    }),
  },
  collections: {
    engagements: collection({
      label: 'Engagements and pricing',
      path: 'src/content/engagements/*',
      slugField: 'title',
      format: { data: 'yaml' },
      columns: ['title', 'price', 'order'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        stage: required('Journey stage', 'e.g. "Discovery", "Assessment and roadmap", "Implementation"'),
        price: required('Price', 'e.g. "Fixed price from £2,950"'),
        duration: required('Duration', 'Elapsed time, e.g. "2 weeks"'),
        effort: fields.text({
          label: 'Effort',
          description: 'Optional. Consultant time the price is built on, e.g. "About 5 consultant days".',
        }),
        summary: multiline('Summary'),
        deliverables: fields.array(required('Item'), { label: 'Deliverables', itemLabel: (p) => p.value }),
        assumptions: fields.array(required('Item'), {
          label: 'Assumptions',
          description: 'What the price assumes about scope, access and client responsibilities.',
          itemLabel: (p) => p.value,
        }),
        exclusions: fields.array(required('Item'), {
          label: 'Not included',
          description: 'Work that is quoted separately.',
          itemLabel: (p) => p.value,
        }),
        nextStep: fields.text({ label: 'What usually happens next', multiline: true }),
        highlight: fields.checkbox({ label: 'Highlight as the best place to start', defaultValue: false }),
        order: fields.integer({ label: 'Order', defaultValue: 100 }),
      },
    }),
    services: collection({
      label: 'Services',
      path: 'src/content/services/*',
      slugField: 'title',
      format: { data: 'yaml' },
      columns: ['title', 'order'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        summary: multiline('Summary'),
        icon: iconField,
        problem: multiline('The problem'),
        approach: multiline('Our approach'),
        deliverables: fields.array(required('Deliverable'), {
          label: 'Deliverables',
          itemLabel: (p) => p.value,
        }),
        outcomes: fields.array(required('Outcome'), { label: 'Outcomes', itemLabel: (p) => p.value }),
        faqs: fields.array(fields.object({ question: required('Question'), answer: multiline('Answer') }), {
          label: 'FAQs',
          itemLabel: (p) => p.fields.question.value,
        }),
        order: fields.integer({ label: 'Order', defaultValue: 100 }),
      },
    }),
    caseStudies: collection({
      label: 'Case studies',
      path: 'src/content/case-studies/*',
      slugField: 'title',
      format: { data: 'yaml' },
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        client: required('Client', 'Can be anonymised, e.g. "Series B fintech"'),
        sector: required('Sector'),
        summary: multiline('Summary'),
        challenge: multiline('Challenge'),
        solution: multiline('Solution'),
        results: fields.array(fields.object({ metric: required('Metric'), label: required('Label') }), {
          label: 'Results',
          itemLabel: (p) => `${p.fields.metric.value} ${p.fields.label.value}`,
        }),
        testimonial: fields.relationship({ label: 'Testimonial', collection: 'testimonials' }),
        services: fields.array(fields.relationship({ label: 'Service', collection: 'services' }), {
          label: 'Services used',
          itemLabel: (p) => p.value ?? '',
        }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
      },
    }),
    posts: collection({
      label: 'Insights',
      path: 'src/content/posts/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        excerpt: multiline('Excerpt'),
        cover: fields.image({
          label: 'Cover image',
          directory: 'src/assets/images/posts',
          publicPath: '../../assets/images/posts/',
        }),
        coverAlt: fields.text({ label: 'Cover alt text' }),
        author: required('Author'),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
        tags: fields.array(required('Tag'), { label: 'Tags', itemLabel: (p) => p.value }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        body: fields.markdoc({ label: 'Body', extension: 'mdoc' }),
      },
    }),
    testimonials: collection({
      label: 'Testimonials',
      path: 'src/content/testimonials/*',
      slugField: 'name',
      format: { data: 'yaml' },
      schema: {
        name: fields.slug({ name: { label: 'Name' } }),
        quote: multiline('Quote'),
        role: required('Role'),
        company: required('Company'),
        consent: fields.checkbox({
          label: 'Client has consented to publication',
          description: 'Testimonials are hidden on the site unless this is ticked.',
          defaultValue: false,
        }),
      },
    }),
    offers: collection({
      label: 'Fixed-price offers',
      path: 'src/content/offers/*',
      slugField: 'title',
      format: { data: 'yaml' },
      columns: ['title', 'price', 'order'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        trigger: required(
          'Buying trigger',
          'The situation the buyer is in, in their words, e.g. "We go live in six weeks."',
        ),
        summary: multiline('Summary'),
        includes: fields.array(required('Item'), { label: "What's included", itemLabel: (p) => p.value }),
        assumptions: fields.array(required('Item'), {
          label: 'Assumptions',
          description: 'What the fixed price assumes, e.g. one web application, access in week one.',
          itemLabel: (p) => p.value,
        }),
        exclusions: fields.array(required('Item'), {
          label: 'Not included',
          description: 'Work that is quoted separately. Protects the fixed price from scope creep.',
          itemLabel: (p) => p.value,
        }),
        duration: required('Duration', 'e.g. "1–2 weeks"'),
        price: required('Price', 'e.g. "Fixed price from £3,950"'),
        service: fields.relationship({
          label: 'Parent service',
          collection: 'services',
          validation: { isRequired: true },
        }),
        order: fields.integer({ label: 'Order', defaultValue: 100 }),
      },
    }),
    faqs: collection({
      label: 'FAQs',
      path: 'src/content/faqs/*',
      slugField: 'question',
      format: { data: 'yaml' },
      schema: {
        question: fields.slug({ name: { label: 'Question' } }),
        answer: multiline('Answer'),
        category: fields.select({
          label: 'Category',
          options: ['General', 'Services', 'AI and data', 'Commercial'].map((c) => ({ label: c, value: c })),
          defaultValue: 'General',
        }),
        order: fields.integer({ label: 'Order', defaultValue: 100 }),
      },
    }),
  },
});

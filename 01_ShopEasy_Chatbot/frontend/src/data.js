// Product facts here must match SYSTEM_PROMPT in backend/app.py.
export const PRODUCTS = [
  { sku: 'SS-EL-101', name: 'Wireless Headphones', price: '$79.99', about: 'Noise cancelling, with 30-hour battery life' },
  { sku: 'SS-EL-202', name: 'Smart Watch', price: '$149.99', about: '1.4-inch display, with 7-day battery life' },
  { sku: 'SS-AP-301', name: 'Cotton Hoodie', price: '$44.99', about: '100% cotton, in sizes S-XXL' },
  { sku: 'SS-HG-401', name: 'Coffee Maker', price: '$64.99', about: '12-cup carafe, with programmable timer' },
]

// `icon` is the path data of a 24x24 line icon.
export const CATEGORIES = [
  {
    id: 'products',
    title: 'Products',
    about: 'Catalogue, prices, specifications and SKU search',
    icon: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    questions: [
      'Show me all available products.',
      'Tell me about SS-EL-101.',
      'What are the specifications of SS-EL-202?',
      'What is the price of the Coffee Maker?',
    ],
  },
  {
    id: 'shipping',
    title: 'Shipping & Delivery',
    about: 'Delivery times, charges and same-day dispatch',
    icon: 'M2 6h12v10H2zM14 10h4l4 3v3h-8M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    questions: [
      'How long does standard shipping take?',
      'How much does express shipping cost?',
      'Do you offer international shipping?',
      'When will my order be dispatched?',
    ],
  },
  {
    id: 'returns',
    title: 'Returns',
    about: '30-day window, eligibility and return shipping',
    icon: 'M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
    questions: [
      'What is your return policy?',
      'Can I return a product after 30 days?',
      'Are personalised products returnable?',
      'Who pays for return shipping?',
    ],
  },
  {
    id: 'refunds',
    title: 'Refunds',
    about: 'Processing time, payment method and digital goods',
    icon: 'M2 6h20v13H2zM2 10h20M6 15h4',
    questions: [
      'What is your refund policy?',
      'How long does a refund take?',
      'Where will my refund be credited?',
      'Are downloaded digital products refundable?',
    ],
  },
  {
    id: 'account',
    title: 'Account Help',
    about: 'Password reset, My Orders and two-factor login',
    icon: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0',
    questions: [
      'How do I reset my password?',
      'Where can I find My Orders?',
      'How do I enable two-factor authentication?',
    ],
  },
  {
    id: 'support',
    title: 'Customer Support',
    about: 'General questions and how to contact us',
    icon: 'M4 14v-2a8 8 0 0 1 16 0v2M4 13h3v6H4zM17 13h3v6h-3zM20 19a4 4 0 0 1-4 3h-3',
    questions: [
      'How can I contact customer support?',
      'Can you help with an unsupported query?',
    ],
  },
]

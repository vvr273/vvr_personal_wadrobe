export type Kind = 'measurement' | 'wishlist' | 'outfit' | 'wardrobe' | 'lesson' | 'topic' | 'expense' | 'expense-preferences';
export type RecordData = { id: string; kind: Kind; [key: string]: any };

export const lessons = [
  { id: 'measure', category: 'Sizing', title: 'Take your measurements', time: '4 min', text: 'Measure over a thin T-shirt, stand naturally, and keep the tape comfortably level. Record chest, waist, shoulder, hip, and inseam in centimetres. Height and weight can help, but garment measurements matter more.', remember: 'Use the brand size chart each time; letter sizes vary.' },
  { id: 'online-size', category: 'Sizing', title: 'Choose a size online', time: '3 min', text: 'Match your body measurements to the product size chart. Check whether its numbers describe the body or the garment, read fit notes and reviews, and check returns before ordering.', remember: 'When unsure, try one item first.' },
  { id: 'fit-check', category: 'Fit', title: 'Check how a garment fits', time: '3 min', text: 'Move your arms, sit, and bend. Look for pulling across the chest or waist, and check shoulder seams, sleeve length, and comfort. A good fit should feel easy while looking neat.', remember: 'Comfort and movement are part of fit.' },
  { id: 'tops', category: 'Clothing types', title: 'T-shirts, polos, and shirts', time: '3 min', text: 'T-shirts suit relaxed days. Polos add a collar while staying comfortable. Casual button-up and Oxford shirts can work for office casual, dinners, and outings.', remember: 'Plain colours and subtle patterns are easy to start with.' },
  { id: 'bottoms', category: 'Clothing types', title: 'Jeans, chinos, and trousers', time: '3 min', text: 'Jeans are casual and durable. Chinos look cleaner and work well for office casual. Trousers are more polished. Start with regular or straight fits and check comfort while sitting.', remember: 'The waistband should stay up without squeezing.' },
  { id: 'basics', category: 'Shopping', title: 'Build a useful foundation', time: '2 min', text: 'Start with versatile basics: a navy polo, a plain neutral T-shirt, a casual shirt, dark jeans, beige chinos, clean neutral sneakers, and a light layer.', remember: 'Fit and coordination matter more than trends.' },
  { id: 'colour', category: 'Colours', title: 'Keep colour combinations simple', time: '2 min', text: 'Neutral colours such as navy, charcoal, white, grey, olive, and beige are easy to combine. Try one new colour or pattern at a time.', remember: 'Choose pieces that work with clothes you already own.' },
  { id: 'office', category: 'Occasions', title: 'Office casual outfit', time: '2 min', text: 'A polo with chinos and clean sneakers is a simple office-casual formula. An Oxford or casual shirt with chinos and loafers is a slightly smarter option.', remember: 'Follow your workplace dress expectations.' },
  { id: 'casual', category: 'Occasions', title: 'Casual days and trips', time: '2 min', text: 'For movies or friends, try a plain T-shirt with dark jeans and sneakers. For a trip, choose comfortable trousers, a T-shirt or polo, and a light layer.', remember: 'Comfort matters when you will be moving around.' },
  { id: 'buying', category: 'Shopping', title: 'Pause before buying', time: '2 min', text: 'Check the fit, think of at least three things you can wear it with, consider the colour, and ask whether you would wear it tomorrow. Review the return policy.', remember: 'Buy for your real life, not an imagined occasion.' },
];

export const navItems = [
  { id: 'home', label: 'Home', icon: '⌂' }, { id: 'guidance', label: 'Guidance', icon: '✳' },
  { id: 'wishlist', label: 'Wishlist', icon: '♡' }, { id: 'outfits', label: 'Outfits', icon: '◒' },
  { id: 'wardrobe', label: 'Wardrobe', icon: '▤' },
];

export const uid = () => crypto.randomUUID();

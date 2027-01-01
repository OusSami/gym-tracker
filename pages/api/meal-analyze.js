import { withAuth } from '../../lib/auth'
export const config = { api: { bodyParser: { sizeLimit: '12mb' } } }

async function callGemini(apiKey, parts) {
  const r = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + apiKey,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 3000, thinkingConfig: { thinkingBudget: 0 } }
      })
    }
  )
  const data = await r.json()
  if (!r.ok || data.error) throw new Error(data?.error?.message || 'HTTP ' + r.status)
  return data?.candidates?.[0]?.content?.parts?.filter(p => p.text && !p.thought).map(p => p.text).join('') || ''
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { imageBase64, imageMime, textInput, mealType, images } = req.body
  const imgList = (Array.isArray(images) ? images : []).filter(i => i && i.data).slice(0, 5)
  if (!imgList.length && imageBase64) imgList.push({ data: imageBase64, mime: imageMime })
  if (!imgList.length && !textInput) return res.status(400).json({ error: 'Need image or text' })

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY not configured' })

  const multi = imgList.length > 1
  const inputSource = imgList.length && textInput ? (multi ? 'the meal photos and description below' : 'the meal photo and description below')
    : imgList.length ? (multi ? 'the meal photos' : 'the meal photo') : 'this meal description: "' + textInput + '"'

  const prompt = [
    'You are an expert clinical dietitian and food scientist with access to USDA FoodData Central and international nutrition databases.',
    '',
    'Analyze ' + inputSource + ' and provide scientifically accurate nutritional data.',
    textInput && imgList.length ? 'User description: "' + textInput + '"' : '',
    multi ? 'The ' + imgList.length + ' photos show the SAME meal from different angles or its different parts (plate, sides, drink, sauce, packaging/label). Combine them into ONE meal total; do not double count items visible in more than one photo. If a photo shows a nutrition label, use its values.' : '',
    'Meal type: ' + (mealType || 'unknown'),
    '',
    'CRITICAL INSTRUCTIONS:',
    '- Use USDA FoodData Central reference values where possible',
    '- Estimate portion sizes visually if photo provided - be realistic (e.g. a plate of pasta is approx 300-400g)',
    '- Calculate each nutrient independently, not from approximations',
    '- For fats: split total fat into saturated, polyunsaturated, monounsaturated, trans',
    '- For vitamins/minerals: use standard reference values per food item',
    '- Be precise - do not round to convenient numbers',
    '- If image is unclear for a specific nutrient, use the most common preparation method',
    '',
    'Return ONLY a raw JSON object. No markdown, no backticks, no explanation outside JSON.',
    '',
    '{',
    '  "meal_name": "Descriptive official name",',
    '  "meal_type": "' + (mealType || 'snack') + '",',
    '  "portion_note": "e.g. 1 plate approx 380g or 2 slices 120g",',
    '  "total_calories": integer,',
    '  "protein_g": number (1 decimal),',
    '  "carbs_g": number (1 decimal),',
    '  "fat_g": number (1 decimal),',
    '  "fiber_g": number (1 decimal),',
    '  "sugar_g": number (1 decimal),',
    '  "saturated_fat_g": number (1 decimal),',
    '  "polyunsaturated_fat_g": number (1 decimal),',
    '  "monounsaturated_fat_g": number (1 decimal),',
    '  "trans_fat_g": number (1 decimal),',
    '  "cholesterol_mg": integer,',
    '  "sodium_mg": integer,',
    '  "potassium_mg": integer,',
    '  "vitamin_a_mcg": integer,',
    '  "vitamin_c_mg": number (1 decimal),',
    '  "calcium_mg": integer,',
    '  "iron_mg": number (1 decimal),',
    '  "health_score": integer 1-10,',
    '  "health_tips": ["specific tip 1", "tip 2"],',
    '  "meal_balance": "1-2 sentence nutritional assessment",',
    '  "glycemic_index": "low|medium|high",',
    '  "allergens": ["gluten", "dairy", "nuts"],',
    '  "vitamins": ["Vitamin A", "Vitamin C"],',
    '  "ingredients": [',
    '    { "name": "ingredient name", "portion": "e.g. 150g", "calories": integer, "protein_g": number, "carbs_g": number, "fat_g": number }',
    '  ]',
    '}',
  ].filter(Boolean).join('\n')

  const parts = [{ text: prompt }]
  imgList.forEach(i => parts.push({ inline_data: { mime_type: i.mime || 'image/jpeg', data: i.data } }))

  try {
    const raw = await callGemini(apiKey, parts)
    const cleaned = raw.replace(/```json|```/gi, '').trim()
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('No JSON found in response')
    const data = JSON.parse(match[0])
    // Cross-validate calories
    const calcCal = (data.protein_g || 0) * 4 + (data.carbs_g || 0) * 4 + (data.fat_g || 0) * 9
    if (data.total_calories && Math.abs(data.total_calories - calcCal) > data.total_calories * 0.3) {
      data.total_calories = Math.round(calcCal)
    }
    return res.status(200).json(data)
  } catch(e) {
    return res.status(500).json({ error: 'Analysis failed: ' + e.message })
  }
}

export default withAuth(handler)

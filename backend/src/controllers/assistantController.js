let vectorStorePromise;

const horseCareDocuments = [
  { pageContent: 'Nutrition basics: Horses are grazing animals. A forage-first diet built around good-quality hay or pasture is a common foundation. Any feed change should be gradual. Discuss individual calories, supplements and weight targets with an equine veterinarian or qualified nutrition professional.', metadata: { topic: 'nutrition', title: 'Forage-first feeding' } },
  { pageContent: 'Water and hydration: Provide clean, accessible fresh water at all times and monitor changes in drinking, manure and appetite. Heat, work and travel can change water needs. A horse that stops drinking or shows signs of dehydration needs prompt veterinary advice.', metadata: { topic: 'hydration', title: 'Water and hydration' } },
  { pageContent: 'Hoof care: Arrange regular farrier visits based on the horse, workload, hoof growth and advice from the farrier. Check hooves daily for stones, heat, swelling, cracks or a sudden change in gait. Sudden lameness should be assessed by a veterinarian.', metadata: { topic: 'hoof care', title: 'Routine hoof checks' } },
  { pageContent: 'Dental care: Equine dental needs vary by age and individual health. A qualified equine dental professional or veterinarian can recommend an examination schedule. Watch for dropping feed, chewing difficulty, head tossing or unexplained weight loss and arrange professional assessment.', metadata: { topic: 'dental', title: 'Dental care' } },
  { pageContent: 'Vaccinations and parasite control: Vaccination and deworming plans should be tailored to the horse, region, exposure risk and local veterinary guidance. Keep product name, batch details, date and next review date in the horse health record. Do not choose medicines or doses from an online chatbot.', metadata: { topic: 'vaccination', title: 'Vaccination and parasite planning' } },
  { pageContent: 'Daily observation: Notice appetite, water intake, manure, behaviour, breathing, movement and general comfort. Recording a baseline makes changes easier to discuss with a veterinarian. This record keeping does not replace examination or diagnosis.', metadata: { topic: 'daily health', title: 'Daily wellness observation' } },
  { pageContent: 'Emergency warning signs: Severe or persistent colic signs, difficulty breathing, uncontrolled bleeding, collapse, inability to stand, suspected fracture, severe wounds or sudden neurological signs need urgent veterinary help. Call an equine veterinarian immediately instead of waiting for an online answer.', metadata: { topic: 'emergency', title: 'When to call an emergency veterinarian' } },
  { pageContent: 'Training and recovery: Build workload gradually, include warm-up and cool-down, provide rest days, and monitor recovery, gait and behaviour. Stop the session if the horse shows pain, lameness, unusual distress or breathing difficulty and contact a veterinarian when appropriate.', metadata: { topic: 'training', title: 'Safe exercise planning' } },
  { pageContent: 'Stable safety: Keep walkways clear, store feed and medicines securely, use safe fencing and ventilation, inspect water containers, and follow product labels for cleaning and storage. Keep emergency contacts visible to stable staff.', metadata: { topic: 'stable safety', title: 'A safer stable' } },
  { pageContent: 'Body condition and weight: Use consistent measurement methods and record weight trends rather than relying on one number. Sudden weight loss, gain or appetite changes should be discussed with a veterinarian. Avoid restrictive feeding plans without professional guidance.', metadata: { topic: 'weight', title: 'Weight and body condition tracking' } }
];

async function getVectorStore() {
  if (!process.env.OPENAI_API_KEY) throw new Error('AI_NOT_CONFIGURED');
  if (!vectorStorePromise) {
    vectorStorePromise = (async () => {
      const [{ OpenAIEmbeddings }, { MemoryVectorStore }] = await Promise.all([
        import('@langchain/openai'), import('@langchain/classic/vectorstores/memory')
      ]);
      const embeddings = new OpenAIEmbeddings({
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small'
      });
      return MemoryVectorStore.fromDocuments(horseCareDocuments, embeddings);
    })().catch((error) => { vectorStorePromise = null; throw error; });
  }
  return vectorStorePromise;
}

export async function askAssistant(req, res, next) {
  try {
    const question = String(req.body.question || '').trim();
    if (!question) return res.status(400).json({ message: 'Enter a question first.' });
    if (question.length > 1000) return res.status(400).json({ message: 'Keep your question under 1,000 characters.' });
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ message: 'AI assistant is not configured yet. Add OPENAI_API_KEY to backend/.env and install the LangChain packages.' });

    const store = await getVectorStore();
    const matches = await store.similaritySearch(question, 3);
    const context = matches.map((doc, index) => `[Source ${index + 1}: ${doc.metadata.title}] ${doc.pageContent}`).join('\n\n');
    const { ChatOpenAI } = await import('@langchain/openai');
    const { HumanMessage, SystemMessage } = await import('@langchain/core/messages');
    const model = new ChatOpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_CHAT_MODEL || 'gpt-4.1-mini',
      temperature: 0.2,
      timeout: 30000,
      maxRetries: 1
    });
    const response = await model.invoke([
      new SystemMessage('You are Horse Haven, a general horse-care education assistant. Answer using only the supplied reference context. Be warm and concise. If context is insufficient, say so. Never diagnose, prescribe medication, calculate drug doses, or replace a veterinarian. For emergency warning signs, tell the user to contact an equine veterinarian immediately. Distinguish general educational information from professional veterinary advice.'),
      new HumanMessage(`Reference context:
${context || 'No matching reference was found.'}

User question: ${question}`)
    ]);
    const answer = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    res.json({ answer, sources: matches.map((doc) => ({ title: doc.metadata.title, topic: doc.metadata.topic })) });
  } catch (error) {
    if (error.message === 'AI_NOT_CONFIGURED') return res.status(503).json({ message: 'AI assistant is not configured. Add OPENAI_API_KEY to backend/.env.' });
    next(error);
  }
}

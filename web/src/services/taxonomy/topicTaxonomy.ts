/**
 * Reusable Exam, Subject, Topic, and Subtopic Taxonomy Architecture
 *
 * Provides hierarchical classification structures for national competitive exams
 * (SSC CHSL, SSC CGL, GATE, etc.), supporting primary and secondary topics,
 * configurable taxonomies, deterministic keywords/patterns, and unclassified fallbacks.
 */

export interface SubtopicDefinition {
  id: string;
  name: string;
  description?: string;
  keywords?: string[];
  patterns?: RegExp[];
}

export interface TopicDefinition {
  id: string;
  name: string;
  description?: string;
  subtopics?: SubtopicDefinition[];
  keywords?: string[];
  patterns?: RegExp[];
  sno?: number;
  canonicalConceptId?: string;
  aliases?: string[];
}

export interface SubjectTaxonomy {
  id: string;
  name: string;
  sectionAliases?: string[];
  topics: TopicDefinition[];
}

export interface ExamTaxonomy {
  examId: string;
  examName: string;
  subjects: SubjectTaxonomy[];
}

// ── Built-in SSC CHSL Taxonomy ──────────────────────────────────────────────

export const SSC_CHSL_TAXONOMY: ExamTaxonomy = {
  examId: 'ssc-chsl',
  examName: 'SSC CHSL',
  subjects: [
    {
      id: 'english_language',
      name: 'English Language',
      sectionAliases: ['english', 'english language', 'part-a', 'part a', 'sec-1', 'section 1'],
      topics: [
        {
          id: 'vocabulary',
          name: 'Vocabulary',
          description: 'Synonyms, antonyms, spelling, idioms, and one word substitution',
          keywords: [
            'synonym',
            'antonym',
            'idiom',
            'phrase',
            'one-word',
            'one word',
            'spelling',
            'spelt',
            'misspelt',
            'homonym',
            'similar in meaning',
            'opposite in meaning',
          ],
          patterns: [
            /\b(most appropriate synonym|most appropriate antonym|synonym of|antonym of)\b/i,
            /\b(select the meaning of the given idiom|select the most appropriate meaning|meaning of the (?:given |underlined )?idiom)\b/i,
            /\b(one-word substitute|one word substitute|single word for the (?:given )?group of words|word which means the same as the group of words|means the same as the given (?:word|group of words))\b/i,
            /\b(spelt incorrectly|incorrectly spelt|correctly spelt|spelled incorrectly|incorrectly spelled|correctly spelled|misspelt word|misspelled word|wrongly (?:spelt|spelled)(?: word)?)\b/i,
            /\b(spelling errors?|contains a spelling error|segment (?:that )?contains a spelling error|sentence (?:which|that)?\s*(?:has|with) no spelling error|no spelling error|with no spelling errors?|has a spelling error)\b/i,
            /\b(meaning of the underlined word|most appropriate meaning of the underlined|meaning of the phrase)\b/i,
            /\b(homonym|homophone|similar in meaning|opposite in meaning)\b/i,
            /\b(word for the group of words|group of words|one who|that which cannot be)\b/i,
            /\b(complete the collocation|collocation|denotation of the highlighted word|denotation of)\b/i,
            /\b(correct use of (?:words and )?spellings?|correct spellings?|wrongly spelt word|select the denotation|denotation of|proverb|meaning of the (?:given |underlined )?(?:idiom|phrase|proverb))\b/i,
            /\b((?:most appropriate|correct)\s+spelling(?:\s+version)?\s+(?:that\s+can\s+|from\s+the\s+given\s+options\s+to\s+|to\s+)?(?:substitute|replace)|(?:substitute|replace)\s+.*with\s+(?:its\s+)?correctly\s+spelt(?:\s+version)?)\b/i,
            /\b([fﬁ]ill in the blank(?:s)?\s+with\s+the\s+(?:correctly\s+(?:spelt|spelled)|meaningful\s+and\s+correctly\s+(?:spelt|spelled))\s+word|(?:correctly\s+(?:spelt|spelled)(?:\s+word)?|correct\s+spelling|meaningful\s+and\s+correctly\s+(?:spelt|spelled)\s+word)\s+(?:from\s+the\s+(?:given\s+)?options\s+)?to\s+[fﬁ]ill\s+in\s+the\s+blank)\b/i,
            /\b(one[- ]word\s+substitution|word\s+that\s+is\s+spelled\s+correctly|spelled\s+correctly)\b/i,
          ],
          subtopics: [
            { id: 'synonyms', name: 'Synonyms', keywords: ['synonym', 'similar in meaning'] },
            { id: 'antonyms', name: 'Antonyms', keywords: ['antonym', 'opposite in meaning'] },
            { id: 'idioms_phrases', name: 'Idioms & Phrases', keywords: ['idiom', 'phrase'] },
            { id: 'one_word_substitution', name: 'One Word Substitution', keywords: ['one word', 'one-word substitute'] },
            { id: 'spellings', name: 'Spellings', keywords: ['spelt', 'spelling', 'misspelt'] },
          ],
        },
        {
          id: 'grammar',
          name: 'Grammar',
          description: 'Error detection, sentence improvement, fill in the blanks, voice and narration',
          keywords: [
            'error',
            'grammatical error',
            'spot the error',
            'sentence improvement',
            'substitute the underlined',
            'replace the highlighted',
            'grammatically correct',
            'fill in the blank',
            'passive voice',
            'active voice',
            'indirect speech',
            'direct speech',
            'tense',
            'preposition',
            'concord',
          ],
          patterns: [
            /\b(contains a grammatical error|segment contains a grammatical error|spot the error|contains an? error|has an error in it|divided into (?:three|four )?segments.*identify the segment(?!.*(?:spelling|spelt|misspelt|spelled))|split into (?:three|four )?segments.*identify the segment(?!.*(?:spelling|spelt|misspelt|spelled))|contains an incorrect preposition|identify the (?:incorrect|grammatically incorrect) sentence)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b(no substitution required|substitute the underlin(?:ed|e) (?:segment|part|phrase|word|words)|substitute the (?:underlined|highlighted) (?:phrase|segment|part|word)|sentence improvement|no improvement required|corrects the (?:following )?sentence)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b(will improve the underlin(?:ed|e) (?:part|segment|phrase)|substitute the underlin(?:ed|e) (?:segment|part|phrase)|erroneous part|contain an error|may contain an error)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b(improve the (?:underlin(?:ed|e)|bracketed|highlighted) part|will improve the (?:underlin(?:ed|e)|bracketed|highlighted) part|substitut(?:e|es) (?:(?:\(replaces\)|to replace) )?the (?:underlin(?:ed|e)|bracketed|highlighted) (?:segment|part|word|word segment|phrase)|improve the \(bracketed\) part)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b(replace the (?:highlighted|underlined|bracketed) (?:part|segment|phrase|word)|replace the highlighted part|improve the (?:given )?sentence|to improve the (?:given )?sentence|most suitable option to replace the highlighted part)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b(contain(?:s)? an? error|may contain an error|erroneous part|grammatically correct|appropriate pronoun|there is an error in the given sentence|one of the parts may contain an error|usage error|correct sentence from the given options|sentence below contains errors|correct use of tenses|correct use of article|replace the incorrect word|best substitute for the (?:bracketed|underlined)|replace the (?:underlined|bracketed) (?:word|segment))\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b([fﬁ]ill in the blanks?|appropriate option to [fﬁ]ill in the blanks?|complete the following sentence)\b/i,
            /\b(superlative degree|comparative degree)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled)\b).*\b([fﬁ]ill in the blank|most appropriate (?:option|word) to [fﬁ]ill in the blank|positive degree of comparison|degree of comparison|future tense|past tense|present tense)\b/i,
            /\b(active (?:voice|form)|passive (?:voice|form)|voice of the given sentence|active\s+to\s+passive|passive\s+to\s+active|change\s+(?:the\s+following\s+)?from\s+(?:active|passive)\s+to\s+(?:passive|active))\b/i,
            /\b(direct (?:speech|voice|form)|indirect (?:speech|voice|form)|reported speech|narration)\b/i,
            /\b(choose ‘No error’|if there is no error)\b/i,
            /^(?!.*\b(?:spelling|spelt|misspelt|spelled|passage|cloze|deleted|blank\s+no|read\s+the\s+following)\b)(?=.*\b(?:select\s+the\s+(?:correct|most\s+appropriate)\s+option)\b)(?=.*\bblanktoken\b).+/i,
          ],
          subtopics: [
            { id: 'error_detection', name: 'Error Detection', keywords: ['grammatical error', 'spot the error'] },
            { id: 'sentence_improvement', name: 'Sentence Improvement', keywords: ['substitute the underlined', 'sentence improvement'] },
            { id: 'fill_in_the_blanks', name: 'Fill in the Blanks', keywords: ['fill in the blank'], patterns: [/^(?!.*\b(?:spelling|spelt|misspelt|spelled|passage|cloze|deleted|blank\s+no|read\s+the\s+following)\b).*\bblanktoken\b/i] },
            { id: 'active_passive_voice', name: 'Active / Passive Voice', keywords: ['active voice', 'passive voice', 'active to passive', 'passive to active'] },
            { id: 'direct_indirect_speech', name: 'Direct / Indirect Speech', keywords: ['direct speech', 'indirect speech'] },
          ],
        },
        {
          id: 'comprehension',
          name: 'Comprehension',
          description: 'Reading comprehension passages, cloze test, and para jumbles',
          keywords: [
            'passage',
            'cloze',
            'comprehension',
            'jumbled',
            'rearrange',
            'shuffling',
            'parajumble',
            'para jumble',
          ],
          patterns: [
            /\b(read the following passage|cloze test|cloze passage|comprehension passage)\b/i,
            /\b(rearrange the given sentences|sentences numbered|jumbled sentences|parts of a sentence (?:labeled|labelled))\b/i,
            /\b(in the following passage some words have been deleted|passage given below)\b/i,
            /\b(blank\s+no\.?\s*\d+|blank\s+number\s*\d+|option\s+for\s+blank|option\s+to\s+[fﬁ]ill in blank)\b/i,
            /\b(arranges the given parts in the correct order|correct order to form a meaningful)\b/i,
          ],
          subtopics: [
            { id: 'reading_comprehension', name: 'Reading Comprehension', keywords: ['passage', 'comprehension'] },
            { id: 'cloze_test', name: 'Cloze Test', keywords: ['cloze', 'deleted', 'numbered blank'] },
            { id: 'para_jumbles', name: 'Para Jumbles', keywords: ['rearrange', 'jumbled', 'parts of a sentence'] },
          ],
        },
      ],
    },
    {
      id: 'general_intelligence_reasoning',
      name: 'General Intelligence & Reasoning',
      sectionAliases: [
        'reasoning',
        'general intelligence',
        'general intelligence & reasoning',
        'part-b',
        'part b',
        'sec-2',
        'section 2',
      ],
      topics: [
        {
          id: 'analogy',
          name: 'Analogy',
          description: 'Semantic, number, and figural analogies',
          keywords: ['analogy', 'related to the third', 'in the same way as', 'related to each other', 'set of numbers'],
          patterns: [
            /\b(related to the third letter-cluster|related to the fifth letter-cluster)\b/i,
            /\b(related to the third term|related to the fifth number|related to the third number)\b/i,
            /\b(in the same way as the (?:first|second) word is related|related to each other in the same way)\b/i,
            /\b(select the word-pair that best represents a similar relationship|select the pair which follows the same pattern)\b/i,
            /\b(based on the (?:english )?alphabetical order.*in the same way|to which of the following is .* related in the same way)\b/i,
            /\b(number-pairs?.*second number is obtained|number-pair.*both numbers are related)\b/i,
            /\b(numbers are related in the same way|set in which the numbers are related|set of numbers.*related in the same way)\b/i,
            /\b(is related to [‘'“"].*in the same way as|word-pair in which the two words are related)\b/i,
            /\b(shares? the same relationship as that shared by|share the same relationship|words? in the word-pair shares?|number set shares? the same relationship)\b/i,
            /\b(choose|select) the related (?:word|letter|number) from the given alternatives\b/i,
            /\b(?:best\s+)?completes?\s+the\s+analogy\b/i,
            /^(?!.*\b(?:coded|coding)\b).*[A-Za-z0-9]+\s*:\s*[A-Za-z0-9]+\s*::\s*[A-Za-z0-9]+\s*:\s*\?/i,
            /\b(?:second\s+word\s+is\s+(?:related\s+to|formed\s+by\s+rearranging\s+the\s+letters\s+of)\s+the\s+first\s+word|applied\s+to\s+the\s+first\s+word\s+to\s+get\s+the\s+second)\b/i,
            /\b(pair\s+of\s+letters\s+is\s+(?:given|related).*product\s+of\s+alphabetical\s+positions|[a-z]+\s+is\s+to\s+[a-z]+\s+as\s+[a-z]+\s+is\s+to)\b/i,
            /[A-Za-z0-9]+\s*:\s*(?:[A-Za-z0-9]+|\$[^:\n]+\$|\?)\s*::\s*[A-Za-z0-9]+\s*:\s*(?:[A-Za-z0-9]+|\?)/i,
            /(?:उस श[ÍíI]द[- ]यु[¹1]म का चयन|संबं[ȶधt]धत ह|उसी तरह से संबं|उस\s+.*-यु[^\s]+\s+को\s+चुन|तीसरे\s+अ[^\s]+-समूह|संबंिधत)/i,
          ],
        },
        {
          id: 'series',
          name: 'Series',
          description: 'Number, letter, and figural series completion',
          keywords: ['series', 'question mark', 'comes next', 'missing term'],
          patterns: [
            /\b(come in place of the question mark \(\?\)|replaces? the question mark|replace the question mark \(\?\))\b/i,
            /\b(which of the following numbers will replace the question mark|which number will replace the question mark)\b/i,
            /\b(select the figure from among the given options that can replace the question mark|complete the (?:given )?series|complete the pattern)\b/i,
            /\b(what\s+comes\s+next|what\s+will\s+(?:be\s+)?come\s+at\s+(?:the\s+)?place\s+of\s+(?:the\s+)?question\s+mark|find\s+the\s+number\s+that\s+(?:fits|breaks\s+the\s+pattern)|breaks\s+the\s+pattern)\b/i,
            /(?:\d+\s*,\s*){3,}(?:\d+\s*,\s*)?\?/,
            /\b(series:|\bseries\b|letter series|number series|figural series)\b/i,
            /\b(find the missing number from|missing number from the below options|missing number in the)\b/i,
            /\b(wrong\s+term|incorrect\s+combination|alternative\s+will\s+fill\s+the\s+blanks?|group\s+in\s+which\s+all\s+numbers\s+belong|which\s+group\s+doesn'?t\s+match)\b/i,
            /(?:ता[ɍr]क[ɢg]क और साथ[µm]क [þp]म|सही क्रम|श्रृंखला)/i,
          ],
        },
        {
          id: 'spatial_visual',
          name: 'Spatial & Visual Reasoning',
          aliases: ['cube_and_dice'],
          description: 'Mirror images, water images, paper folding, cubes and dice, embedded figures',
          keywords: [
            'mirror image',
            'water image',
            'paper folding',
            'unfolded',
            'folded',
            'cube',
            'cubes',
            'dice',
            'embedded figure',
            'hidden inside',
          ],
          patterns: [
            /\b(correct mirror image|mirror is placed (?:on|at) (?:the )?(?:line|right|bottom)|mirror is placed on the line [A-Z]{2}|right (?:mirror )?image of the (?:given )?(?:question|figure|combination)|water image|mirror image of the given)\b/i,
            /\b(sequence of folding a (?:piece of )?paper|sheet of paper is folded|manner in which the folded paper has been cut|paper is folded and cut|paper is folded along the dotted line|unfolded figure|punch holes?|manner in which the folded paper)\b/i,
            /\b(opposite face of the cube|opposite to the face (?:showing|having)|face opposite to|different positions of the same dice|positions of the same dice are shown|cube is made by folding|dice are shown|faces of the dice)\b/i,
            /\b(given figure is embedded|embedded in the given figure|option figure in which the given figure is embedded|figure [A-Z0-9] is embedded|rotation is not allowed|hidden inside)\b/i,
            /(?:figure\s*(?:\([a-z0-9]\)\s*)?is embedded)/i,
            /\b(transparent sheet|folded at the dotted line|sheet of paper would appear if it is folded|pattern would appear when the transparent sheet is folded)\b/i,
            /\b(how many (?:triangles|rectangles|squares|circles))\b/i,
            /(?:दर्पण|कागज को मोड़|मोड़ा और काटा)/i,
          ],
        },
        {
          id: 'coding_decoding',
          name: 'Coding & Decoding',
          description: 'Letter coding, number coding, and substitution codes',
          keywords: ['coded as', 'written as', 'code language', 'coding decoding'],
          patterns: [
            /\b(is coded as|written as in a certain code(?: language)?|coded language)\b/i,
            /\b(in a certain code(?: language)?|in a code language|how (?:will|is) .* (?:be )?written in that code|how (?:will|is) .* (?:be )?coded)\b/i,
            /\b(code for .* is|how will you\s+code|word\s+is\s+coded\s+to\s+form\s+the\s+second\s+word|alphabetic\s+coding\s+pattern|coding\s+logic)\b/i,
            /\b(rearranging\s+(?:specific\s+positions\s+of\s+)?the\s+letters|rearrange\s+the\s+letters|letter-coding\s+pattern|alphabetic\s+pattern.*transformation|two\s+notations\s+to\s+represent\s+numbers|certain\s+number\s+system.*represent|consonants?\s+between\s+the\s+\d+|(?:3\^?\{?rd\}?|2\^?\{?nd\}?)\s+letter\s+of\s+every)\b/i,
            /(?:is|are)\s+written\s+as\b.*\b(?:how|what)\s+is\b.*\bwritten\b/i,
          ],
        },
        {
          id: 'classification',
          name: 'Classification',
          description: 'Odd one out across words, letters, or numbers',
          keywords: ['odd', 'different', 'classification', 'does not belong'],
          patterns: [
            /\b(three of the following four are alike|odd one out|identify\s+the\s+odd\s+one)\b/i,
            /\b(select the odd letter-cluster|select the odd word|select the odd number|four letter-clusters have been given|four words have been given)\b/i,
            /\b(one is different|does not belong to the group|different from the other three|not\s+like\s+the\s+others|does\s+not\s+follow\s+the\s+same\s+pattern|groups\s+does\s+not\s+follow\s+the\s+same\s+(?:arithmetic\s+)?rule|does\s+not\s+satisfy)\b/i,
            /(?:तीन श[ÍíI]द एक|अलग श[ÍíI]द को|चार श[ÍíI]द|अलग है|भिन्न है)/i,
          ],
        },
        {
          id: 'logical_reasoning',
          name: 'Logical Reasoning',
          description: 'Syllogism, Venn diagrams, blood relations, direction sense, and mathematical operations',
          keywords: [
            'syllogism',
            'statement',
            'conclusion',
            'venn diagram',
            'blood relation',
            'direction',
            'mathematical signs',
            'interchange',
          ],
          patterns: [
            /\b(statements:[\s\S]*conclusions:?|read the given statements and conclusions|syllogism)\b/i,
            /\b(ranked (?:from (?:the )?)?(?:top|bottom)|rank from (?:the )?(?:top|bottom)|ranks? \d+(?:st|nd|rd|th)?|position from (?:the )?(?:left|right|top|bottom)|\d+(?:st|nd|rd|th)? from (?:the )?(?:left|right|top|bottom)|in a row of \d+ (?:students|boys|girls|chairs|workers|people|persons)|standing in a (?:straight )?line|sitting in a row|students are between them|between them\. find (?:maximum|minimum|total))\b/i,
            /\b(statements are given(?:,)? followed by|statements and conclusions)\b/i,
            /\b(venn diagram|classes shown in the following|represented by the venn diagram)\b/i,
            /\b(pointing to a photograph|how is .* related to|mother|father|brother|sister|son|daughter|paternal|maternal)\b/i,
            /\b(interchange of signs|mathematically correct|which two signs should be interchanged|(?:are|should be) interchanged)\b/i,
            /\b(numbers that must be interchanged|equation correct)\b/i,
            /\b(sequence of signs|correctly solve the given equation|replacing the \* signs?)\b/i,
            /\b(correct combination of mathematical signs|signs to replace [‘'“"][a-z0-9][‘'“"] sequentially|interchanges are made in signs and numbers|interchanging the two signs)\b/i,
            /\b(means [‘'“"]?[+\-×÷/*][‘'“"]? and|what will be the value of the following expression)\b/i,
            /\b(stands for\b.*\bstands for\b|denotes\b.*\bdenotes\b)/i,
            /['"‘“]?[+\-×÷/*−]['"’”]?\s+means\s+['"‘“]?(?:[+\-×÷/*−]|plus|minus|times|multiplied\s+by|divided\s+by)/i,
            /\b(leap year|calendar|day of the week|what was the day|clock)\b/i,
            /\b(arrange the following words|logical and meaningful order|arrangement of the following (?:words|phrases)|order of the given words)\b/i,
            /\b(logical and meaningful sequence|meaningful sequence|arranged in a logical order)\b/i,
            /\b(arranged in (?:english )?alphabetical order|dictionary order|letters will remain unchanged|meaningful english word)\b/i,
            /\b(direction|turns (?:left|right)|facing (?:north|south|east|west)|distance between starting point)\b/i,
            /\b(costs? ₹?\d+.*spends? ₹?\d+|arithmetic reasoning|ages? of [a-z] and [a-z]|total number of heads and feet)\b/i,
            /\b(denominations of|share is half of|got thrice as many sums wrong|ratio of the first and the second as also)\b/i,
            /\b(teams? (?:take part|playing) in a tournament|plays? (?:one |every )?match with every other|have different amounts? of rupees|distributed among three friends|number of girls in a class)\b/i,
            /\b(times as old as|years? ago.*after \w+ years|salary is \d+.*ratio|divided among three persons|spent \d+ more than \d+ times|sum of the squares of three numbers|boys in a class of \d+ students)\b/i,
            /\b(addresses?\s+are\s+identical|identical\s+to\s+the\s+address|identify\s+the\s+(?:similar|identical)\s+address)\b/i,
            /\b((?:meaningful|four-letter|three-letter)\s+english\s+words?\s+can\s+be\s+formed|cannot\s+be\s+formed\s+using\s+the\s+letters\s+of)\b/i,
            /\b(identify\s+the\s+assumptions?|assumptions?\s+that\s+must\s+hold)\b|\bassumptions?\s*:/i,
            /\b(sitting\s+around\s+a\s+circle|facing\s+the\s+cent(?:er|re)|second\s+to\s+the\s+(?:left|right)\s+of|immediate\s+(?:left|right)\s+of)\b/i,
            /\b(after\s+interchanging\b.*equations?\s+will\s+hold\s+true|equations?\s+will\s+hold\s+true)\b/i,
            /(?:[+\-×÷*#@$%]\s*=\s*[+\-×÷*−]|if\s+\d+\s*[$@%#&*]\s*\d+\s*=\s*\d+|\\text\{\s*\\?[%$@]\s*\})/i,
            /\b((?:two\s+numbers\s+are\s+in\s+ratio|ratio\s+of\s+two\s+numbers).*sum\s+is|sum\s+of\s+\d+\s+and\s+\d+\s+is\s+multiplied\s+by|tournament\s+of\s+\d+\s+players|plays?\s+every\s+other\s+player|if\s+\$?x\s*[+\-]\s*\d*y\s*=\s*\d+\$?.*find\s+\$?x\$?)\b/i,
            /\b(choose\s+the\s+address\s+that\s+is\s+(?:exactly\s+)?the\s+same|come\s+last\s+in\s+a\s+dictionary|last\s+word\s+in\s+the\s+sentence|chronological\s+order\b.*age\/history|relation\s+between\s+statement\s+i\s+and\s+statement\s+ii|i\s+is\s+the\s+cause\s+and\s+ii\s+is\s+the\s+effect|course\s+of\s+action)\b/i,
            /\b(which\s+(?:of\s+the\s+following\s+)?equations?\s+is\s+correct|interchanging\s+the\s+given\s+two\s+signs|swapped\s+to\s+correct|replace\s+special\s+characters\s+with\s+mathematical\s+signs|means\s*['"‘“]?[+\-×÷/*−])\b/i,
            /\b(probability\s+of\s+drawing|total\s+cost|two-digit\s+number|planned\s+to\s+split|sugar\s*:\s*water|milk\s*(?:and|:)\s*water|parrots\s+and\s+rabbits|simple\s+interest|average\s+of\s+both|\d+%\s+of\s+a\s+certain\s+number|machines\s+complete\s+a\s+task|train\s+\d+\s*m\s+long|upstream.*downstream|\blcm\b\s+of|present\s+age\s+is|sum\s+of\s+digits\s+is\s+a\s+divisor|geometric\s+progression)\b/i,
            /evaluate\s+\$\([^)]+\)\s*\\times/i,
            /(?:Õयाम|ȯरया|मोȱहनी|अनुज|कɡ माता|बेटɟ|भाई है|का भाई|का राम)/i,
            /(?:कथन और निष्कर्ष|वेन आरेख|रक्त संबंध)/i,
          ],
        },
      ],
    },
    {
      id: 'quantitative_aptitude',
      name: 'Quantitative Aptitude',
      sectionAliases: [
        'quant',
        'quantitative aptitude',
        'mathematics',
        'maths',
        'mathematical abilities',
        'mathematical ability',
        'part-c',
        'part c',
        'sec-3',
        'section 3',
      ],
      topics: [
        {
          id: 'arithmetic',
          name: 'Arithmetic',
          description: 'Percentage, profit & loss, ratio, average, interest, time & work, distance',
          keywords: [
            'percent',
            'percentage',
            'profit',
            'loss',
            'discount',
            'marked price',
            'cost price',
            'selling price',
            'ratio',
            'proportion',
            'average',
            'simple interest',
            'compound interest',
            'time and work',
            'pipes',
            'cistern',
            'speed',
            'distance',
            'train',
            'km/h',
            'mixture',
            'alligation',
            'partnership',
            'investment',
            'boat',
            'stream',
            'upstream',
            'downstream',
            'work',
            'expenditure',
            'savings',
            'income',
          ],
          patterns: [
            /\b(profit (?:of|percentage|percent)|loss (?:of|percentage|percent)|discount (?:of|percentage|percent)|marked price|selling price|cost price|single discount equivalent|successive discounts?|markup percentage|earned a profit|incurred a loss)\b/i,
            /\b(simple interest|compound interest|annual interest|compounded (?:annually|half-yearly|quarterly)|rate of interest|sum of money lent|invested at (?:an? )?interest|sum amounts to)\b/i,
            /\b(can (?:complete|finish|do) (?:a|the) (?:piece of )?work|can (?:complete|finish|do) (?:a|the) task|take[s]? \d+ days to complete|working together|alone can complete|efficiency of|pipes? (?:and|or) cisterns?|fill a tank|empty the tank)\b/i,
            /\b(speed of|distance (?:covered|travelled)|distance between (?:two )?(?:cities|stations|towns|villages|places|them)|average speed|train covers|trains? running|crosses a (?:pole|platform|bridge|train)|boat (?:and|in) stream|upstream|downstream|relative speed|km\/h|m\/s|walking at (?:a )?speed)\b/i,
            /\b(ratio of|in the ratio|fourth proportional|third proportional|mean proportional|divided (?:between|among) .* in the ratio|proportional to)\b/i,
            /\b(average (?:of|weight|age|score|marks|speed|height|temperature|runs)|average of any two|mean of the numbers)\b/i,
            /\b(mixture|alligation|solution containing|ratio of milk and water|ratio of acid and water|concentrations? of .* are|mixed in the ratio|share in the profit|partnership)\b/i,
            /\b(spends \d+% of (?:his|her) income|expenditure increases|income and expenditure|savings)\b/i,
            /\b(in a constituency|voters? are|price of a (?:commodity|article)|consumption|can do \d+%(?: of a work)?|monthly income|donated? \d+%|discount for paying in cash|success to failure ratio|number is (?:increased|decreased) by \d+%)\b/i,
            /\b(price of an article (?:increases|decreases)|increases? by \d+%.*decreased? by \d+|decreased? by \d+%.*increased? by \d+|what is the net (?:increase|decrease)|relation between x and [yz]|appeared for an examination|secured \d+ marks more than|students?,? [a-z] and [a-z], appeared|can respectively complete a piece of work|complete a piece of work in \d+.*days)\b/i,
            /\b(divided between|proportions?\s+\d+\s*:\s*\d+|ratio between|attendance of|percentage of attendance)\b/i,
            /\b(started\s+a\s+business|start\s+a\s+business|invests?\s+₹?\s*[\d,]+.*(?:months?|profit)|invested\s+₹?\s*[\d,]+.*(?:months?|profit)|(?:rented|rent)\s+a\s+(?:field|pasture).*portion\s+of\s+the\s+rent)\b/i,
            /\b(average\s+(?:monthly|weekly|annual|yearly)|annual\s+return\s+on\s+his\s+investment|monthly\s+rent\s+he\s+charges|earning\s+a\s+\d+%\s+commission|total\s+commission\s+earned)\b/i,
            /\b(complete\s+a\s+task\s+in\s+\d+\s+days|capable\s+of\s+completing\s+a\s+job\s+in|capable\s+of\s+filling\s+a\s+tank|additional\s+time.*fill\s+the\s+tank)\b/i,
            /\b(price\s+of\s+petrol.*hike|per\s+litre.*mileage.*monthly\s+expenditure|travels\s+[\d.]+\s+km\s+in\s+\d+\s+minute.*how\s+far|\d+\\?%\$?\s+of\s+\$?[a-z]\$?\s*=.*find\s+\$?[a-z]\$?\s*:\s*\$?[a-z])\b/i,
            /\b(extra\s+discount|interest\s+rate|annual\s+rate\s+of|compounded|find\s+(?:the\s+)?(?:ratio\s+[a-z]\s*:\s*[a-z]|compound\s+ratio\s+[a-z]\s*:\s*[a-z])|compound\s+ratio|percentage\s+of\s+a\s+number|\d+%\s+of\s+a\s+number\s+is\s+[\d.]+\s+(?:more|less)\s+than|remaining\s+numbers\s+may\s+be\s+proportional|more\s+than\s+(?:\d+%|\w+-thirds)\s+of\s+that\s+number|alcohol\s+and\s+water|annual\s+bonus|competitive\s+exam\s+with\s+\d+|field\s+trip\s+for\s+\d+|how\s+many\s+more\s+days|complete\s+(?:the|a)\s+job|complete\s+a\s+certain\s+task|more\s+efficient\s+as\s+a\s+worker|purchases?\s+\d+\s+(?:novels?|shirts?|pens?|items?)|consecutive\s+(?:even|odd|integers)|rent\s+a\s+pasture|monthly\s+average\s+salary)\b/i,
            /(?:if\s+[A-Za-z]\s*:\s*[A-Za-z]\s*=\s*\d+\s*:\s*\d+|ratio\s+[A-Za-z]\s*:\s*[A-Za-z]|[A-Za-z]\s+is\s+\d+%\s+more\s+than\s+[A-Za-z]|\d+%\s+of\s+\$?[a-z]\$?\s+is\s+equal\s+to\s+\d+%\s+of\s+\$?[a-z]\$?|\d+%\s+of\s+\([A-Z]\s*[+\-]\s*[A-Z]\))/i,
          ],
        },
        {
          id: 'number_system',
          name: 'Number System',
          description: 'Divisibility, remainder, HCF, LCM, fractions, and surds',
          keywords: [
            'divisible',
            'remainder',
            'hcf',
            'lcm',
            'prime',
            'unit digit',
            'fractions',
            'surds',
            'simplification',
            'bodmas',
            'factor',
          ],
          patterns: [
            /\b(divisible by|divided by .* leaves a remainder|remainder when|divisibility rule|completely divisible)\b/i,
            /\b(hcf and lcm|highest common factor|least common multiple|greatest common divisor|\bhcf\b|\blcm\b)\b/i,
            /\b(unit digit of|unit's digit|number of prime factors|number of factors|prime number|composite number|coprime|co-prime)\b/i,
            /\b(find the value of the expression|simplify the following|simplified value of|recurring decimal|ascending order of the fractions?|largest among the fractions?|value of [—\-]+\s*is)\b/i,
            /\b(continued\s+fraction|arrange\s+the\s+fractions?\b.*\bascending\s+order|irrational|reciprocal|prime factorisation|co-prime)\b/i,
            /\b(simplify|continued\s+fraction)(?=\s*:)/i,
            /^(?!.*(?:\\sin|\\cos|\\tan|\bsin\b|\bcos\b|\btan\b|polynomial|x\^2|y\^2|a\^3)).*\bevaluate(?=\s*:)/i,
            /\$?\d+\^[23]\s*[+\-]\s*\d+\^[23]/,
            /\\sqrt\{[^}]+\}\s*\+\s*\\sqrt\{[^}]+\}.*\bwhich\s+is\s+greater\b/i,
            /\b(find\s+the\s+product\b|result\s+of\s+\$?\d|square\s+formation|express\s+[\d.]+\s+as\s+a\s+fraction|identify\s+the\s+incorrect\s+relationship|which\s+of\s+the\s+following\s+equals\s+\d+|multiply\s+[\d.]+\s+by\s+[\d.]+)\b/i,
            /(?:2\.5%\s+of\s+200|0\.1\s*\+\s*0\.01|\\frac\{\(0\.1|\(\s*0\.\d+\^\{?[23]\}?|\$\\sqrt\{\(?(?:18|12|388|6\s*\+)|\\sqrt\{\([^}]*\\sqrt\{|\$\d+\^\{?3\}?\s*\+\s*\d+\^\{?3\}?\s*[+\-]\s*\d+\^\{?3\}?|\$\\left\(\\frac|\$\(\\frac|what\s+will\s+come\s+in\s+place\s+of\s+\?|find\s+the\s+value\s+of\s+\$\\frac|\$\(\\sqrt)/i,
          ],
        },
        {
          id: 'algebra',
          name: 'Algebra',
          description: 'Linear equations, algebraic identities, and polynomials',
          keywords: ['algebra', 'polynomial', 'equation', 'identity', 'quadratic', 'linear equation', 'variable', 'expression'],
          patterns: [
            /(?:if\s*x\b\s*[\+\-\*\/=]|if\s*[a-cxyz]\b\s*[\+\-\*=]|x\s*\+\s*1\/x|x\s*[\+\-]\s*\\frac\{1\}\{x\}|x\^2|x\^3|y\^2|y\^3|a\^2|b\^2|c\^2|x\s*\+\s*y\s*[\+\=]|xy\s*=|xyz\s*=|value of\s*\(?[a-cxyz0-9\s\+\-\*\/]*[xyz][a-cxyz0-9\s\+\-\*\/]*\)?|find the value of\s+\(?[a-cxyz]\b\s*[\+\-])/i,
            /\b(algebraic expression|linear equations?|quadratic equations?|roots of the equation|polynomial|factor of the polynomial)\b/i,
            /(?:if\s+[0-9a-cxyz√\s\+\-\*\/]*[xyz][0-9a-cxyz√\s\+\-\*\/]*\s*=\s*[0-9a-cxyz√\s\+\-\*\/]+.*then.*value of)/i,
            /(?:x\^2|y\^2|z\^2|a\^2|b\^2|c\^2|x\^3|y\^3|z\^3|a\^3|b\^3|c\^3|x²|y²|z²|a²|b²|c²|x³|y³|z³|a³|b³|c³|x\*|y\*|z\*|a\*|b\*|c\*)/i,
            /(?:if\s*[xyz]\b\s*[\+\-\*\/=]|if\s*[a-c]\b\s*[\+\-\*=]|3ab[c]?|if\s*a\^?[\d\?]*\s*[\+\-\u2013\u2014\*]\s*b\^?[\d\?]*\s*=)/i,
            /(?:if\s+24[v√]3x|if\s*x\^?\d*\s*[\+\-]\s*1\/x|\(x\^?\d*\s*[\+\-]\s*\d*x|\(a\s*[\+\-]\s*b\)\^?\d*\s*[\u2013\u2014\-]\s*3ab)/i,
            /(?:if\s*\([0-9]*[a-cxyz]\s*[\+\-\u2013\u2014]\s*\d+\)\^?[23\?]|then\s+what\s+is\s+the\s+value\s+of\s+[xyz]\b)/i,
            /\b(solve\s+system\b|cubic\s+equation)\b/i,
            /(?:\$?[a-z]\s*[+\-]\s*\\frac\{1\}\{[a-z]\}|\$?\\sqrt\{[a-z]\}\s*[+\-]\s*\\frac\{1\}\{\\sqrt\{[a-z]\}\}|\$[a-z]\^\{?\d\}?\s*[+\-]\s*\\frac\{1\}|\$[a-z]\s*[+\-]\s*b\s*=)/i,
          ],
        },
        {
          id: 'geometry',
          name: 'Geometry',
          description: 'Triangles, circles, tangents, chords, and polygons',
          keywords: [
            'triangle',
            'circle',
            'circles',
            'tangent',
            'chord',
            'radius',
            'radii',
            'diameter',
            'angle',
            'congruent',
            'bisector',
            'centroid',
            'circumcentre',
            'incentre',
            'orthocentre',
            'secant',
            'cyclic quadrilateral',
          ],
          patterns: [
            /(?:in\s*(?:a\s*)?triangle|in\s*(?:[Δ∆\u2206]|a)?abc|sides?\s+[a-z]{2}\s+and\s+[a-z]{2}|circumcentre|incentre|centroid|orthocentre|equilateral triangle|isosceles triangle|right-angled triangle|similar triangles?|angle\s+bisector|bisectors?\s+of\s+[\u2220\u2221\u2222\u22232\s]*[A-Z]{3})/i,
            /\b(circles? .* intersect|tangent to a circle|chord of a circle|radius of a circle|direct common tangent|transverse common tangent|common chord|length of the chord|subtends an angle|intersect at (?:a point|the points?|points?)|concentric circles|cyclic quadrilateral|secant|distance between (?:the |their )?centres|centres of (?:two )?circles|lines? touch(?:es)? the circles?|touch the circles? at [A-Z])\b/i,
            /\b(regular polygon|interior angle|exterior angle|supplementary angle|complementary angle|vertically opposite angle)\b/i,
            /\b(quadrilateral [A-Z]{4} lie on a circle|quadrilateral [A-Z]{4}|circle is inscribed|inscribed in a|touching sides)\b/i,
            /(?:let\s+a?abc\s*~|similar triangles?|triangles?.*~\s*a?[a-z]{3})/i,
            /\b(chords? [A-Z]{2}.*intersect|tangents? from (?:an? )?(?:external|outside) point|from (?:an? )?(?:external|outside) point.*tangents?|tangents? [A-Z]{2}|tangents? (?:PA|PB|PQ|PT)|centres? of (?:a |the |two )?circles?|is a triangle.*where|obtuse|acute|perpendicular on)\b/i,
            /(?:in\s+(?:a\s+)?a?abc|bisectors?\s+of\s+[z\u2220\u2221\u2222\u22232\s]*[a-z]{1,3}|meet\s+at\s+(?:point\s+)?[o0]\s+within\s+the\s+triangle|inside\s+the\s+triangle|polygon\s+of\s+\d+\s+sides|triangles?\s+can\s+be\s+drawn|2boc\s*=|zboc\s*=|2a\s*=|za\s*=)/i,
            /\b(?:the\s+)?line\b.*\bpasses\s+through\b/i,
            /\b(right\s+triangle\s+has\s+sides|regular\s+octagon|ten-sided\s+polygon|non-overlapping.*circles|distinct\s+common\s+tangents?|slope\s+of\s+(?:the\s+)?line|y-intercept\s+of|midpoint\s+of\s+(?:segment|line)|diagonals\s+in\s+a\s+hexagon|congruent\s+to\s+[Δ∆]|sides\s+that\s+are\s+twice\s+the\s+length\s+of)\b/i,
          ],
        },
        {
          id: 'mensuration',
          name: 'Mensuration',
          description: 'Area, perimeter, surface area, and volume of 2D and 3D figures',
          keywords: [
            'volume',
            'surface area',
            'cylinder',
            'cone',
            'sphere',
            'hemisphere',
            'perimeter',
            'circumference',
            'perimeter of a circle',
            'cube',
            'cuboid',
            'trapezium',
            'rhombus',
            'area of',
            'prism',
            'pyramid',
          ],
          patterns: [
            /\b(circumference of (?:a |the )?circle|circumference of (?:a |the )?(?:semi-circle|circular|sphere)|radius of a circle is .* (?:find|what is) the (?:circumference|area)|area of (?:a |the )?circle)\b/i,
            /\b((?:circular|circle|disc|wheel|park|pizza|path|sector|ring)\b.*\b(?:area|circumference)\b|\b(?:area|circumference)\b.*\b(?:circular|circle|disc|wheel|sector)\b)\b/i,
            /\b((?:cylindrical|hemispherical|spherical|conical|cubical|cuboidal)\b.*\b(?:radius|height|volume|surface area|rises by))\b/i,
            /\b(total surface area|curved surface area|lateral surface area|volume of (?:a|the))\b/i,
            /\b(right circular cone|right circular cylinder|solid sphere|hollow sphere|hemisphere|cuboid|cube|prism|pyramid|frustum)\b/i,
            /\b(melted to form|melted and recast|area of (?:a |the )?(?:triangle|trapezium|rhombus|parallelogram|quadrilateral|circular field)|perimeter of (?:a |the )?(?:triangle|semi-circle|sector)|(?:three )?sides of a triangle are)\b/i,
            /\b(rectangular park|cost of fencing|parallel sides of a trapezium|trapezium)\b/i,
            /\b(each side of (?:a )?rectangle is (?:increased|decreased)|length of a rectangle is (?:decreased|increased)|diagonals of a rhombus are|area \(in cm\?\)|perimeter of (?:a )?rectangle|area of the rectangle)\b/i,
            /\b(hollow\s+metallic\s+sphere|melted\s+to\s+make|divide\s+a\s+cuboid|signboard\s+has\s+a\s+radius|circular\s+signboard|identical\s+cubical\s+pieces|cubical\s+cake)\b/i,
          ],
        },
        {
          id: 'trigonometry',
          name: 'Trigonometry',
          description: 'Trigonometric ratios, identities, and heights and distances',
          keywords: ['sin', 'cos', 'tan', 'cot', 'sec', 'cosec', 'trigonometry', 'height', 'elevation', 'depression'],
          patterns: [
            /\b(\\sin|\\cos|\\tan|\\cot|\\sec|\\csc|cosec|sin\s*\(?|cos\s*\(?|tan\s*\(?|cot\s*\(?|sec\s*\(?|cosec\s*\(?|sin\^2|cos\^2|tan\^2|cot\^2|sec\^2|cosec\^2|sinθ|cosθ|tanθ|cotθ|secθ|cosecθ)\b/i,
            /\b(angle of elevation|angle of depression|height of a (?:tower|pole|tree|cliff|building)|pole stands vertically|top of a (?:tower|hill|cliff)|radians?\s+in\s+degrees?|degrees?\s+in\s+radians?)\b/i,
            /\b(angle\s+at\s+which\s+the\s+sun\s+is\s+elevated|angles\s+of\s+depression\s+of\s+two\s+cars|rope\s+makes\s+an\s+angle|taut\s+wire.*angle|makes\s+an\s+angle\s+of\s+\d+°)\b/i,
          ],
        },
        {
          id: 'data_interpretation',
          name: 'Data Interpretation',
          description: 'Bar diagrams, pie charts, tables, and histograms',
          keywords: ['bar graph', 'pie chart', 'histogram', 'table', 'data interpretation', 'bar chart'],
          patterns: [
            /\b(study the (?:given )?table|study the (?:given )?graph|study the (?:given )?pie chart|study the (?:given )?bar (?:chart|graph)|study the (?:given )?histogram|given table represents|given bar graph shows|given pie-?chart shows|based on the (?:given )?table|based on the data in the table|pie chart represents|bar diagram shows|bar graph represents)\b/i,
            /\b(the (?:following|given) graph (?:shows|gives|represents)|graph shows the|graph gives the|following bar graph|following table|study the (?:following|given) (?:chart|diagram)|units\s+sold\s+of)\b/i,
          ],
        },
      ],
    },
    {
      id: 'general_awareness',
      name: 'General Awareness',
      sectionAliases: [
        'general awareness',
        'ga',
        'gk',
        'general knowledge',
        'part-d',
        'part d',
        'sec-4',
        'section 4',
      ],
      topics: [
        {
          id: 'history',
          name: 'History',
          description: 'Ancient, medieval, modern history and Indian freedom struggle',
          keywords: [
            'dynasty',
            'emperor',
            'battle',
            'revolt',
            'mughal',
            'british',
            'movement',
            'harappa',
            'vedic',
            'ruler',
            'sultanate',
            'viceroy',
            'governor-general',
            'monument',
            'treaty',
            'ashoka',
            'chola',
            'gupta dynasty',
            'gupta empire',
            'maurya',
            'delhi sultanate',
            'freedom struggle',
            'congress session',
            'revolt of 1857',
            'gandhi',
            'partition',
            'swaraj',
          ],
          patterns: [
            /\b(battle of|dynasty|reign of|founded the|ruler of|emperor|sultan of|mughal emperor|chola(?:s| dynasty| empire)?|maurya(?:n| dynasty| empire)?|gupta(?:'?s)? (?:dynasty|empire|period|era|ruler|rulers|king|kings|age|administration)|chandra\s*gupta|samudra\s*gupta|kumara\s*gupta|delhi sultanate|harappan?|indus valley|vedic period)\b/i,
            /\b(indian national congress|freedom struggle|governor[ -]general|viceroy|revolt of 1857|quit india|civil disobedience|non-cooperation|swaraj|partition of bengal|treaty of|poona pact|rowlatt act)\b/i,
            /\b(written by.*in ancient|built the.*temple|monument|qutub minar|red fort|taj mahal|ajanta|ellora|caves|stupas?|inscriptions?|edicts? of ashoka)\b/i,
            /\b(mahatma gandhi|mother of|father of|satyagraha|sabarmati|charkha|dandi march|round table conference)\b/i,
            /\b(convention of|war in the year|satya shodhak samaj|jyotirao phule|nawab of|rohilla|british rule in india|last nails to the co(?:f|ff)in|kalidas|pingali venkayya)\b/i,
            /\b(sher shah suri|grand trunk road|mahmud of ghazni|muhammad ghori|firoz shah|tug(?:h)?laq|alamgir|bahadur shah|inscriptions? of|coins? of|ruling dynasty)\b/i,
            /\b(all-world religious conference|parliament of religions|chicago (?:address|conference)|swami vivekananda|ramakrishna mission|arya samaj|brahmo samaj|prarthana samaj|theosophical society|young bengal)\b/i,
            /\b(author of.*(?:meghdoot|meghaduta|arthashastra|shakuntal|panchatantra|rajatarangini|kadambari|kumarasambhava|malavikagnimitram)|written by.*(?:kalidasa?|kautilya|banabhatta|kalhana|bhasa|sudraka))\b/i,
            /\b(meghdoot|meghaduta|shakuntal[a-z]*|abhijnanasakuntalam|raghuvamsh[a-z]*|kumarasambhava|malavikagnimitram|arthashastra|mudrarakshasa|mric?chakatik[a-z]*|panchatantra|kadambari|harshacharita|rajatarangini|gitagovinda|ashtadhyayi|mahabhashya|brihatsamhita|brihatkathakosa|kalidasa?|bhasa|sudraka|banabhatta|kautilya|vishakhadatta|kalhana|bilhana|bhavabhuti)\b/i,
            /\b(regulating\s+act\s+of\s+1773|pitt'?s?\s+india\s+act|charter\s+act\s+of\s+\d{4}|company'?s\s+administration)\b/i,
            /\b(mathura\s+art|margi\s+sangita|mughal\s+(?:architecture|tombs?)|hasht-bihisht|purana\s+qila|gandhara\s+art|bimbisara|kosalan|dehliwal|ring-fencing\s+policy|second\s+afghan\s+empire|educational\s+event|charter\s+act|act\s+of\s+1793|gangaikonda\s+cholapuram|hindu\s+beg|humayun'?s|sarthavaha|sharangadeva|sangeet\s+ratnakara|victorian\s+gothic\s+buildings)\b/i,
            /\b(gwalior\s+fort|golconda\s+fort|chittorgarh\s+fort|kangra\s+fort|shore\s+temple|meenakshi\s+temple|sun\s+temple\s+at\s+(?:modhera|konark)|jagannath\s+temple|deogarh\s+temple|capuchin\s+church|notre\s+dame\s+des\s+anges|churches\s+of\s+old\s+goa|nagara(?:-|\s+)?style|nagara\s+temple|dravida(?:-|\s+)?style|dravidian\s+architecture|mandapa|gopurams?|shikhara|vimana|nalanda\s+school|mathura\s+school|gandhara\s+images?|gothic\s+revival|colonial\s+indian\s+architecture|french\s+colonial\s+architecture|temple\s+architecture\s+in\s+india|ancient\s+temples\s+in|ashokan\s+pillar|dhauli|sultanganj|kushana-period|ruler.*period\s+of\s+reign)\b/i,
            /\b(bhakti\s+traditions|saguna\s+and\s+nirguna|mahajanapada|vijayanagara|krishnadevaraya|harihara\s+i|alauddin\s+khilji|zawabit|gupta-era|dasaparadha|kushana\s+rulers|devaputra|babur|akbar'?s\s+policy|sulh-i-kul|mughal\s+provincial\s+capital|khums|kunbis|maratha\s+society|shivaji|baji\s+rao|rashtrakutas|buddhist\s+councils?|metta|disciple\s+of\s+buddha|first\s+tirthankara|rigveda|samaveda|yajurveda|atharvaveda|vedanga|samhita|suktas|mandala\s+of\s+the\s+rigveda|ashtanga\s+sangraha|chanhudaro|mohenjodaro|mesolithic|paleolithic|prehistoric\s+periods|marco\s+polo|ibn\s+battuta)\b/i,
            /\b(age\s+of\s+consent\s+act|khongjom\s+war|tikendrajit|federal\s+court\s+of\s+india|government\s+of\s+india\s+act|defence\s+of\s+india\s+act|indian\s+councils\s+act|morley-minto|montagu-chelmsford|dyarchy|princely\s+states|sati\s+in\s+british\s+india|william\s+bentinck|baji\s+raut|swadeshi\s+movement|chidambaram\s+pillai|bhikaji\s+cama|wood'?s\s+despatch|potti\s+sriramulu|jayaprakash\s+narayan|total\s+revolution|ilbert\s+bill|chapekar\s+brothers|rani\s+gaidinliu|india\s+council|bagha\s+jatin|binoy,\s*badal|alluri\s+sitarama\s+raju|rampa\s+rebellion|permanent\s+settlement|lord\s+cornwallis|subsidiary\s+alliance|thakkar\s+bapa)\b/i,
          ],
        },
        {
          id: 'geography',
          name: 'Geography',
          description: 'Physical geography, rivers, mountains, plateaus, and climate',
          keywords: [
            'river',
            'tributary',
            'mountain',
            'plateau',
            'ocean',
            'climate',
            'monsoon',
            'soil',
            'strait',
            'dam',
            'lake',
            'national park',
            'wildlife sanctuary',
            'biosphere reserve',
            'port',
            'pass',
            'boundary',
            'border',
            'state',
            'tropic of cancer',
            'himalayas',
            'ghats',
            'island',
            'peninsula',
            'delta',
          ],
          patterns: [
            /\b(originates from|tributary of|flows into|dam is in|lake is (?:located|situated)|waterfall|river basin|delta)\b/i,
            /\b(highest peak|mountain range|himalayas?|western ghats|eastern ghats|pass connects|border is (?:a|the)|shares? (?:its )?boundary with|shares? border with|transit point between|located in which state|in which district of|coldest place|hottest place|deepest)\b/i,
            /\b(national park|wildlife sanctuary|biosphere reserve|black soil|alluvial soil|red soil|laterite soil|monsoon|tropic of cancer|equator|latitude|longitude)\b/i,
            /\b(bridge which connects|setu|dhola[–-]sadiya|connects assam|separates? nepal|separates? .* from|states separates)\b/i,
            /\b(on which river is|on the banks of which|sanctuary|gahirmatha|chamera|shares? (?:(?:its|the|the longest|longest)\s+)?(?:boundary|border)|census 2011|density of population|metamorphic rock|rock successions|largest reserve of|meadows and pastures|bugyal|kolleru lake|power plant located|swami vivekananda airport|popularly known as [‘'“"]?dakshin ganga|solar system|farthest from the sun|closest to the sun)\b/i,
            /\b(port is located|ports? of india|highest point in .* range|peak is the|avalanche|chain of islands|archipelago|lowest number of districts|highest number of districts|wide end of a river|estuary)\b/i,
            /\b(glacial\s+(?:landforms?|valleys?)|hanging\s+valleys?|water-?sharing\s+treat(?:y|ies)|mahakali\s+river|ganga\s+water\s+treaty|types?\s+of\s+landslides?|rock\s+fall|rockslide)\b/i,
            /\b(population\s+density|population\s+explosion|national\s+population\s+policy|death\s+rates?\s+decline.*birth\s+rates?|light\s+industr(?:y|ies)|heavy\s+industr(?:y|ies)|cooperative\s+sector\s+industr(?:y|ies)|non-?metallic\s+minerals?|iron\s+and\s+steel\s+is\s+considered)\b/i,
            /\b(weather\s+element|climate\s+services?|climate\s+change\s+(?:response|adaptation|mitigation)|rising\s+sea\s+levels?|mangrove\s+(?:cell|plantation|forests?)|mishti\s+scheme|chotanagpur\s+plateau)\b/i,
            /\b(indian\s+desert|spillways|dams?\s+is\/are\s+correct|iron\s+ore\s+reserves|sugar\s+industry|inorganic\s+chemicals|agro-based\s+industries|kudremukh|aluminium\s+smelting|glacial\s+till|meanders?|limestone\s+cave|atmosphere\s+layer|solar\s+storms?|thermosphere|space\s+weather|eco-tourism\s+policy|protected\s+areas|coral\s+reef|demographic\s+statistics|age-specific\s+rates|demography|oxygen\s+concentration|earth'?s\s+atmosphere|land\s+area\s+covers\s+what\s+percentage|mangrove\s+regeneration)\b/i,
            /\b(atmospheric\s+laye+rs|earth'?s\s+surface\s+atmosphere|two\s+gases\s+dominate\s+earth|major\s+climatic\s+zones|\bbwhw\b|temperature\s+variation\s+in\s+southern\s+india|convectional\s+rainfall|cave\s+feature|stalactite|wind-eroded\s+landforms|active\s+volcanoes|physiographic\s+features|peninsular\s+plateau|chambal\s+ravines|shola\s+ecosystem|aravalli\s+green\s+wall|wetlands?\s+under|permaculture|\baqi\s+value\b|green\s+credit\s+programme|national\s+river\s+conservation|clean\s+ganga|bari\s+doab|singi\s+khamban|kaleshwaram\s+irrigation|groundwater\s+reservoirs|dugong|international\s+big\s+cat\s+alliance|national\s+aquatic\s+ecosystem|pensilungpa\s+glacier)\b/i,
            /\b(population\s+growth|rate\s+of\s+natural\s+increase|population\s+distribution|demographic\s+transition|components\s+of\s+population\s+change|population\s+stabilization|population\s+pyramid|juvenile\s+population|total\s+population\s+in\s+2011|sex\s+ratio\s+in\s+2011|census\s+of\s+india|density\s+of\s+roads|railways\s+in\s+india|rural-urban\s+linkages|temporary\s+human\s+settlements|mineral\s+deposits|minerals\s+(?:is\s+found|in\s+india)|mineral\s+oil\s+produc\w*|oil\s+fields?|digboi|textile\s+industry|fertilizer\s+industry|kamuthi\s+solar|solar\s+power\s+production|urban\s+infrastructure.*\bamrut\b|detroit\s+of\s+india)\b/i,
          ],
        },
        {
          id: 'polity',
          name: 'Polity & Constitution',
          description: 'Constitution of India, articles, amendments, fundamental rights, and parliament',
          keywords: [
            'article',
            'constitution',
            'amendment',
            'fundamental rights',
            'fundamental duties',
            'directive principles',
            'president',
            'parliament',
            'lok sabha',
            'rajya sabha',
            'supreme court',
            'high court',
            'governor',
            'chief minister',
            'panchayati raj',
            'election commission',
            'cag',
            'attorney general',
            'preamble',
            'ordinance',
            'writs',
            'citizenship',
            'political parties',
          ],
          patterns: [
            /\b(article \d+|which article of the constitution|constitutional amendment|constitution (?:[a-z0-9\-]+ )?amendment(?: act)?|schedule of the constitution|part of the indian constitution|presidential assent|granted assent to which constitution)\b/i,
            /\b(fundamental right|fundamental duties|directive principles|president of india|vice president|prime minister|chief minister of|governor of|sworn in as|sworn in as the|chief justice|supreme court|high court|\bparliament\b(?!\s+of\s+religions)|lok sabha|rajya sabha|speaker of the lok sabha|election commission|panchayati raj|cag of india|attorney general|comptroller and auditor general)\b/i,
            /\b(preamble|writs? (?:of|under)|citizenship act|emergency provisions?|constituent assembly|drafting committee|bihar legislative|state legislative)\b/i,
            /\b(sachar committee|justice.*sachar|sarkaria commission|punchhi commission|swaran singh committee|balwant rai mehta committee|ashok mehta committee|dhar commission|fazal ali commission|gadgil commission|kasturirangan committee|kothari commission|shah commission|law commission of india)\b/i,
            /\b(committee was (?:set up|constituted|appointed) to (?:study|examine|review|recommend)|commission was (?:set up|constituted|appointed) to)\b/i,
            /\b(union cabinet|portfolio of|micro, small and medium enterprises|minister of|cabinet minister|under the ministry of|ministry of (?:home affairs|finance|defence|external affairs|law and justice|personnel|railways|education))\b/i,
            /\b(as per the constitution of india|15th finance commission|union territor|partial statehood|legislative assembly|member of the legislative assembly|minimum age requirement to become|political part(?:y|ies)|defence minister|president of which party)\b/i,
            /\b(parliamentary proceedings?|matters per day as per their priority|electoral literacy|anti-defection law)\b/i,
            /\b(indian\s+constitu(?:ti|t|i)?on|india\s+constitution|constitution\s+of\s+india|original\s+indian\s+constitution|constituti?on\s+day|draft(?:ed)?\s+a\s+constitution\s+for\s+india|articles?\s+of\s+the\s+(?:indian\s+)?constitution|soul\s+of\s+the\s+constitution|procedure\s+established\s+by\s+law.*constitution|bicameralism.*constitution)\b/i,
            /\b(schedule\s+(?:[ivx]+|\d+)\s+of\s+the\s+constitution|union\s+list|state\s+list|concurrent\s+list|three\s+legislative\s+lists|42nd\s+amendment|proclamation\s+of\s+national\s+emergency|states?\s+reorganisation\s+act|zonal\s+council|bharatiya\s+nagarik\s+suraksha\s+sa[mn]hita|bharatiya\s+sakshya\s+adhiniyam|bharatiya\s+nyaya\s+sa[mn]hita|indian\s+federalism)\b/i,
            /\b(money\s+bill|financial\s+bill|delegated\s+legislation|removed\s+from\s+the\s+list\s+of\s+fundamental|doctrine\s+of\s+severability|minimum\s+age\s+required\s+to\s+contest|presidential\s+election|sixth\s+schedule|article\s+246a|berubari\s+union|kesavananda\s+bharati|s\.?\s*r\.?\s*bommai|reasonable\s+classification|inter-state\s+council)\b/i,
            /\b(uniform\s+civil\s+code|goa\s+civil\s+code|\bbsa,?\s*2023\b|\bbnss\b|zero\s+fir|schedule\s+vii|collective\s+responsibility\s+clause|borrowing\s+powers\s+of\s+states|all-india\s+service|solicitor\s+general\s+of\s+india|national\s+commission\s+for\s+minorities|taxes\s+on\s+railway\s+fares|grants-in-aid\s+to\s+states.*article|imposes\s+a\s+new\s+tax)\b/i,
          ],
        },
        {
          id: 'economics',
          name: 'Economics',
          description: 'Indian economy, inflation, GDP, fiscal policy, and banking',
          keywords: [
            'gdp',
            'inflation',
            'rbi',
            'budget',
            'fiscal',
            'monetary',
            'five year plan',
            'economy',
            'tax',
            'gst',
            'banking',
            'repo rate',
            'sebi',
            'niti aayog',
            'imps',
            'neft',
            'rtgs',
            'poverty',
            'unemployment',
            'fdi',
            'disinvestment',
            'microfinance',
            'venture capital',
            'foreign exchange',
            'depreciation',
          ],
          patterns: [
            /\b(gross domestic product|net domestic product|\bgdp\b|fiscal deficit|monetary policy|reserve bank of india|\brbi\b|repo rate|reverse repo|inflation|consumer price index|wholesale price index)\b/i,
            /\b(five year plan|union budget|goods and services tax|\bgst\b|direct tax|indirect tax|banking sector|full form of imps|full form of neft|sebi|niti aayog|venture capital (?:fund|investment|financing|firm|industry)|venture capitalists?|foreign direct investment|\bfdi\b|balance of payments)\b/i,
            /\b(loan in instalments|amortisation|payment of a loan|headquarters of .* bank|union bank of india|reserve bank|state bank)\b/i,
            /\b(full form of swift|swift\b|market structure|oligopoly|monopoly|bad money drives out good|gresham|liquid assets held by financial|bank accounts? does not earn any interest|human development index|public sector company|most profitable public sector|goldman sachs|disinvestment)\b/i,
            /\b(in economics|arbitrage|blue[- ]chip|crude steel production|state financial corporation|non[- ]performing assets?|\bnpa\b)\b/i,
            /\b(foreign exchange reserves?|forex reserves?|external debt|foreign exchange milestone)\b/i,
            /\b(bilateral\s+investment\s+treaty|one\s+nation\s+one\s+ration\s+card|portability\s+of\s+food\s+grains|udan\s+scheme|viability\s+gap\s+funding|financial\s+services\s+through\s+postmen|\bippb\b)\b/i,
            /\b(consumer\s+goods\s+industry|ease\s+of\s+doing\s+business|brics\s+startup|production\s+possibility\s+frontier|index\s+of\s+economic\s+freedom|economic\s+liberalisation|world\s+competitiveness\s+index|quantity\s+demanded|mahalanobis\s+model|bop\s+crisis|industrial\s+policy|globalization\s+led\s+to|sectoral\s+focus|economic\s+role\s+of\s+the\s+government|india-australia\s+economic|ecta\b|saarc\b|energy\s+transition\s+index|svamitva\s+scheme|esanjeevani|carbon\s+emissions)\b/i,
            /\b(agriculture\s+infrastructure\s+fund|india\s+industrial\s+land\s+bank|national\s+single\s+window\s+system|\bnsws\b|india-uzbekistan\s+bit|economic\s+diplomacy|import\s+substitution|five[- ]year\s+plans?|sixth\s+(?:five-year\s+)?plan|plan\s+holiday|planning\s+commission|minimum\s+needs\s+programme|mahalanobis|\bipr\s+1956\b|green\s+revolution|fertilizer\s+subsidies|liberalization|liberalisation|new\s+economic\s+policy|economic\s+policy\s+reforms|economic\s+reforms\s+in\s+india|license\s+raj|lpg\s+reforms|navratnas|land\s+reforms|self-reliance.*early\s+planning\s+era|indian\s+planning\s+demonstrate|1991\s+reforms|industrial\s+licensing)\b/i,
            /\b(opportunity\s+cost|law\s+of\s+demand|indifference\s+curve|snob\s+effect|scarcity\s+definition\s+of\s+economics|single\s+commodity\s+as\s+representative|capital\s+receipts|revenue\s+deficit|revenue\s+account|revenue\s+expenditure|revenue\s+receipts|autonomous\s+investment|\bcrr\b.*\bslr\b|expansionary\s+fiscal\s+policy|mixed\s+economy|joint\s+sector\s+industries|output\s+markets|modern\s+currency\s+systems|lead\s+bank\s+scheme|operation\s+flood|soil\s+health\s+card|pm-kmy|pm-kusum|primary\s+aim\s+of\s+ties|logistics\s+performance\s+index|world\s+trade\s+organization|\bwto\b|globalization|globalisation|carbon\s+markets?\s+in\s+india|intellectual\s+property\s+rights.*policy|psu\s+ownership|aggregate\s+demand)\b/i,
          ],
        },
        {
          id: 'general_science',
          name: 'General Science',
          description: 'Basic physics, chemistry, biology, and scientific phenomena',
          keywords: [
            'cell',
            'atom',
            'acid',
            'base',
            'vitamin',
            'disease',
            'newton',
            'force',
            'element',
            'chemical formula',
            'organ',
            'enzyme',
            'hormone',
            'photosynthesis',
            'mitochondria',
            'bacteria',
            'virus',
            'optics',
            'sound',
            'gravity',
            'friction',
            'density',
            'si unit',
            'periodic table',
            'ph value',
            'alloy',
            'metal',
            'non-metal',
            'respiration',
            'blood',
            'heart',
            'kidney',
            'brain',
            'liver',
            'pancreas',
            'digestion',
            'plant',
            'physics',
            'chemistry',
            'biology',
          ],
          patterns: [
            /\b(branch of biology|deals with the study of|structure of organisms|deficiency of vitamin|function of (?:the )?(?:liver|kidney|heart|brain|pancreas|mitochondria|ribosome|lysosomes?)|produced by which organ|enzyme|hormone|blood group|red blood cells?|white blood cells?|photosynthesis|plant cell|animal cell|chromosome|dna|rna|pathogen|infectious disease|bacterial disease|viral disease)\b/i,
            /\b(si unit of|law of motion|newton's|gravitational|acceleration due to gravity|speed of light|refraction|reflection|lens|focal length|kinetic energy|potential energy|atmospheric pressure|sound waves?|frequency of|electric current|ohm's law|battery|capacitor|linked capacitors)\b/i,
            /\b(chemical formula of|chemical name of|atomic number|atomic mass|periodic table|ph value|acidic|basic|litmus paper|baking soda|washing soda|bleaching powder|rusting of iron|alloy of|brass is an alloy|bronze|isotope|valency)\b/i,
            /\b(vapourisation|condensation|distillation|evaporation|sublimation|metals? has an ore|ore named|galena|haematite|bauxite|cinnabar)\b/i,
            /\b(highest-frequency|frequency|electromagnetic waves?|gamma rays?|x-rays?|ultraviolet|infrared|radio waves?|computer memory|frequently accessed data|e-cigarettes?|tobacco|nicotine)\b/i,
            /\b(nutrient.*cause of goiter|water borne disease|flowerless plants|gymnosperm|angiosperm|rhodopsin|visual purple|largest bone in the human body|human body|eardrum|swimmers ﬂoat in water|buoyancy|organic compound|odour of rotten eggs|benjamin franklin|lightning)\b/i,
            /\b(operating system|search engine|\b(?:random access memory|ram and rom|sram|dram|rom and ram|\bram\b\s+(?:memory|cache|chip|size|storage)|\brom\b)\b|eeprom|eprom|cobol|software|cloud computing|paas|saas|iaas|ubuntu|blockchain|artificial intelligence|supercomputer|algorithm|binary system|binary logic|\baix\b|pivot table|information & communication technology|ict\b|microsoft windows.*storing configuration|robotics process automation|edvac|generation computers)\b/i,
            /\b(systolic and diastolic|part of the leaf|petiole|satellite .* was launched|isro|space agency|flower colours?|pigments called|carotenoid|anthocyanin|constellation|ursa major|saptarshi|not an? output device|not an? input device)\b/i,
            /\b(cellular\s+respiration|\batp\b|lysosomes?|cell\s+organelles?|rigid\s+body|angular\s+velocity|axis\s+of\s+rotation|aerospace\s+systems?\s+engineering|generative\s+design|bharatiya\s+antariksh\s+station)\b/i,
            /\b(pleiotropy|heavy\s+box.*stop\s+it|aditya-l1|latent\s+heat|burnt\s+by\s+steam|orbital\s+regime|nisar\b|sun-synchronous\s+orbits?|circadian\s+rhythm|least\s+distance\s+of\s+distinct\s+vision|solar\s+wind\s+at\s+l1|plant\s+hormones?|resistance\s+of\s+a\s+conductor|pm2\.5|pm10|transpiration|ideal\s+gases?|human\s+antibodies|lagrangian|satellite\s+type|cross-border\s+transmission\s+line)\b/i,
            /\b(sslv-d2|\bsslv\b|\bpslv\b|nvs-02|gslv|gaganyaan|hlvm3|\bnglv\b|spadex|bharatiya\s+antariksha?\s+station|space\s+vision\s+2047|mars\s+orbiter\s+mission|insat|spherex|mace\b.*telescope|spark\s+torch\s+igniters|satellite\s+imagery|urban\s+light\s+pollution|conductor\s+of\s+heat|ideal\s+fluid|thermodynamic\s+processes|electric\s+lamp|nichrome|spherical\s+mirror|concave\s+mirror|solar\s+furnaces?|secondary\s+rainbow|thrown\s+vertically\s+upwards|bohr\s+model|nuclear\s+fission|beta-plus|alpha\s+particle)\b/i,
            /\b(biomolecule|glycogen|type\s+of\s+nutrient|micronutrient|macronutrient|connective\s+tissues|tendons.*ligaments|eukaryotic\s+cells|cytoskeleton|phloem|chlorophyll|stomata|universal\s+immunisation\s+programme)\b/i,
          ],
        },
        {
          id: 'current_affairs_static_gk',
          name: 'Static GK & Current Affairs',
          description: 'Awards, sports, festivals, dance forms, books & authors, national symbols',
          keywords: [
            'festival',
            'dance',
            'folk dance',
            'classical dance',
            'award',
            'olympics',
            'book',
            'author',
            'stadium',
            'sports',
            'medal',
            'trophy',
            'cup',
            'asian games',
            'commonwealth games',
            'cricket world cup',
            'padma shri',
            'padma bhushan',
            'padma vibhushan',
            'bharat ratna',
            'nobel prize',
            'unesco',
            'heritage',
            'appointed as',
            'summit',
            'yojana',
            'scheme',
            'longest',
            'tallest',
            'highest',
            'first in india',
          ],
          patterns: [
            /\b(classical dance of|folk dance of|traditional dance form|art forms? of|celebrated in which state|harvest festival|fair is held in|intangible cultural heritage|unesco's? list of|gharana|musical instrument|carnatic|hindustani)\b/i,
            /\b(padma shri|padma bhushan|padma vibhushan|bharat ratna|nobel prize|sahitya akademi|oscar|dadasaheb phalke|khel ratna|arjuna award|recipient of|winner of the|presented with the award)\b/i,
            /\b(olympic games|asian games|commonwealth games|cricket world cup|icc\b|fifa\b|associated with which sports?|won (?:the )?(?:gold|silver|bronze) medal|stadium is located|trophy is associated with|cup is associated with|captain of the)\b/i,
            /\b(author of the book|book .* was written by|biography of|autobiography of|who wrote the book|famous novel)\b/i,
            /\b(summit (?:was held|\d{4} held|held in)|was (?:the )?[\w\s]+ summit (?:[0-9]{4} )?held|statue of unity|appointed as the|sworn in as|schemes? was launched|pradhan mantri .* yojana|first woman|first man|tallest|highest statue|largest in the world|in may \d{4}|in june \d{4}|in july \d{4}|in august \d{4}|in september \d{4}|in october \d{4}|in november \d{4}|in december \d{4}|in january \d{4}|in february \d{4}|in march \d{4}|in april \d{4})\b/i,
            /\b(director of the f[ií]lm|directed the f[ií]lm|f[ií]lm|movie|national champion|seven-time national champion|world .* day|international .* day|on the occasion of|epic poem|epic|kamayani|written the epic|google incorporated|private company|founded in|incorporated as)\b/i,
            /\b(mohiniyattam|sanjhi art|chikankari|man booker|pulitzer prize|velodrome|test match|billiards|tennis|uefa champions league|khelo india|international runs|batsman|wicket keeper|author of which of the following books|author of [“"‘'].*[”"'’]|with which of the following sports is|playing it my way|global peace index|environmental performance index|soorya festival|national institute of nutrition)\b/i,
            /\b(special olympics|won a total of .* medals|ramon magsaysay|vyas samman|joan miro prize|folk songs?|traditional music|wrote the book|cultural festival|festival celebrated in)\b/i,
            /\b(brought out the publication|publication [‘'“"].*[’'”"]|published the (?:report|publication)|released the (?:report|index)|report titled)\b/i,
            /\b(judo|santosh\s+trophy|cross\s+country\s+championships?|long\s+jump|high\s+jump|triple\s+jump|pole\s+vault|paralympic(?:s|\s+gold)|chess\s+championship|national\s+championship|athlete.*take-?off)\b/i,
            /\b(indian\s+classical\s+music|ragas?|72-mela|kalbelia\s+dance|goncha\s+festival|pongtu\s+festival|celebrated\s+by\s+the\s+[\w\s]+tribe|observed\s+to\s+seek\s+blessings|statements?\s+about\s+the\s+[\w\s]+festival|latina|phamsana|valabhi|shape\s+of\s+its\s+roof)\b/i,
            /\b(global\s+(?:cities|firepower)[\w\s]*\d{4}|world\s+competitiveness\s+ranking|military\s+strength\s+ranking|cop-\d+|brics\b.*meeting|hosted\s+the\s+meeting|launched\s+on\s+.*day\s+\d{4}|special\s+session\s+in\s+\d{4})\b/i,
            /\b(freestyle\s+wrestling|vijender\s+singh|national\s+institute\s+of\s+sports|padma\s+awardees?|kol[iy]\s+dance|mim\s+kut|kharchi\s+puja|panthi\s+dance|panthi\s+steps|jhora|poikkal\s+kuthirai|tusu\s+festival|bhagoria|hornbill|tippani|losar|nuakhai|ghoomar|chhau|domkach|svarajati|dangi\s+nritya|paika|kalbelia|basketball|brace["'”]?\s+in\s+football|own\s+goal|handball|subroto\s+cup|taekwon-do|karate\s+championship|asian\s+athletics|javelin\s+throw|amateur\s+athletics\s+federation|dronacharya\s+award|badminton\s+court|high\s+jump|fencer|cadet\s+epee|nomadic\s+elephant|mitra\s+shakti|maitri\s+military|corruption\s+perceptions?\s+index|golden\s+passport|swachh\s+vayu|because\s+words\s+matter|sahela\s+re|arranged\s+marriage|an\s+area\s+of\s+darkness|diamond\s+league|konark\s+sun\s+temple|musical\s+instrument|folk\s+music|ek\s+ped\s+maa|trilateral\s+highway|indian\s+olympic\s+association|kho\s+kho|temple\s+style|core\s+tribe|national\s+green\s+hydrogen\s+mission|karam\s+celebrations?|1900\s+paris\s+games|first\s+olympic\s+medals?|world\s+championship\s+swimming|winter\s+olympics?|shiva\s+keshavan|world\s+athletics\s+championships?|match\s+the\s+dance)\b/i,
            /\b(heart:\s*a\s+history|edgar\s+award|last\s+man\s+in\s+tower|neeraj\s+chopra\s+story|moor'?s\s+last\s+sigh|indica:\s*a\s+deep|burnt\s+sugar|era\s+of\s+darkness|silk\s+roads|sleeping\s+on\s+jupiter|revolutionary\s+inheritance|heart\s+lamp|negotiating\s+mughal\s+law|the\s+tatas|a\s+fine\s+balance|why\s+nations\s+fail|inheritance\s+of\s+loss|jinnah:\s*his\s+successes|international\s+booker\s+prize|pen\s+pinter\s+prize)\b/i,
            /\b(hockey|milkha\s+singh|olympic|swimming\s+stadium|cricket\s+dismissals|intercontinental\s+cup|sculling\s+in\s+swimming|en\s+passant|pawn\s+promotion|water\s+polo|kabaddi|national\s+games|long\s+jumpers|lane\s+width.*athletes|relay\s+races?|\bfiba\b|football\s+goal\s+post|indian\s+super\s+league|durand\s+cup|indian\s+football\s+season|grand\s+slam|discus\s+throw|bunch\s+start|boxing|badminton|squash|\bcwg\s+2022\b|kho-kho|\bnada\b.*(?:india|anti-doping)|anti-doping|prohibited\s+substances\s+in\s+sports|vijay\s+kumar|archery\s+championships|sushil\s+kumar|test\s+series\s+against|women'?s\s+league)\b/i,
            /\b(annamacharya|bhupen\s+hazarika|thang-ta|nyokum|jawa\s+festival|fagli|rauf\b|rouf\s+dance|kashmiri\s+music|bissu\s+mela|kambala\s+festival|pola\s+festival|rhythmic\s+cycle|hojagiri|burrakatha|kharchi\s+festival|hemis|tamasha|dangi\b|ka\s+shad\s+suk\s+mynsiem|bonalu\s+festival|\bteer\b|jhumar|lord\s+dharnath|thoda|urumi|wangala|mopin|garia\s+carnival|dumhal|phuldei|karam\s+tree|gangaur|dhrupad|pandwani|rumtek\s+monastery|panthi\s+dancers)\b/i,
            /\b(brics\b|quad\b|bimstec|chabahar\s+port|kaladan\s+multimodal|tiger\s+triumph|sampriti|rashtriya\s+vigyan\s+puraskar|global\s+gender\s+gap\s+report|travel\s+and\s+tourism\s+development\s+index|happiness\s+index|global\s+firepower|sustainable\s+development\s+report|climate\s+change\s+performance\s+index|world\s+press\s+freedom\s+index|gyan\s+bharatam\s+mission|bharatpol\s+portal|dak\s+karmayogi|national\s+disaster\s+response\s+force|chairperson\s+of\s+the\s+(?:national\s+statistical|railway\s+board)|air\s+chiefs|republic\s+day\s+celebrations|all-abilities\s+park|green\s+hydrogen\s+(?:hub|mission)|prithvi\s+vigyan|pm\s+evidya|\bumang\b|jal\s+jeevan\s+mission|\bamrut\b|mission\s+amrit\s+sarovar|development\s+partnership\s+with\s+sri\s+lanka|land\s+of\s+the\s+thunder\s+dragon)\b/i,
          ],
        },
      ],
    },
    {
      id: 'computer_knowledge',
      name: 'Computer Knowledge',
      sectionAliases: [
        'computer',
        'computer knowledge',
        'computer basics',
        'tier 2 computer',
        'computer knowledge module',
        'module-i',
        'module 1',
      ],
      topics: [
        {
          id: 'computer_basics',
          name: 'Computer Basics',
          description: 'CPU, memory, input/output devices, and system software',
          keywords: [
            'cpu',
            'ram',
            'rom',
            'cache',
            'memory',
            'hardware',
            'motherboard',
            'bus',
            'input device',
            'output device',
            'storage',
            'ssd',
            'hard disk',
            'printer',
            'scanner',
            'monitor',
            'control unit',
            'alu',
            'register',
          ],
          patterns: [
            /\b(central processing unit|\bcpu\b|\bram\b|\brom\b|cache memory|input device|output device|secondary storage|primary memory|motherboard|system bus|arithmetic logic unit|\balu\b|control unit|registers?|magnetic disk|optical disk|solid state drive|\bssd\b|barcode reader|biometric sensor)\b/i,
            /\b(extra bit included with a binary|parity bit|mini-din connector|ps\/2|erasable programmable read-only memory|\beprom\b|diameter of a blu-ray|blu-ray disc|qr code|first mechanical computer|charles babbage|memory chip stores \d+ mb|bytes does it contain|computer port provides high-speed|backup method copies only files changed)\b/i,
            /\b(hdmi|displayport|daisy\s+chaining|\bmst\b|tmds\s+signaling|hardware\s+handshaking|rts\/cts|copy-on-write|snapshot|enterprise\s+storage|file\s+compression|cloud\s+storage)\b/i,
          ],
        },
        {
          id: 'operating_systems',
          name: 'Operating Systems & Shortcuts',
          description: 'Windows, Linux, files, folders, and keyboard shortcuts',
          keywords: [
            'operating system',
            'windows',
            'linux',
            'unix',
            'macos',
            'shortcut',
            'ctrl +',
            'file system',
            'file explorer',
            'task manager',
            'gui',
            'cli',
            'kernel',
            'file extension',
          ],
          patterns: [
            /\b(operating systems?|windows 1[01]|windows 10|windows 11|file explorer|task manager|control panel|command prompt|kernel|open source operating system|unix|linux|aix is the operating system|android|ios|file extension)\b/i,
            /\b(shortcut key|keyboard shortcut|ctrl\s*\+\s*[a-z0-9]|alt\s*\+\s*[a-z0-9]|shift\s*\+\s*[a-z0-9]|f[1-9]|f1[0-2]|function key)\b/i,
          ],
        },
        {
          id: 'ms_office',
          name: 'MS Office',
          description: 'MS Word, MS Excel, MS PowerPoint features and functions',
          keywords: [
            'ms word',
            'ms excel',
            'powerpoint',
            'worksheet',
            'formula',
            'cell',
            'slides',
            'office 365',
            'ms office',
            'ribbon',
            'tab',
            'spreadsheet',
            'presentation',
          ],
          patterns: [
            /\b(ms word|ms excel|ms powerpoint|office 365|ms-excel|ms-word|word 365|excel 365|powerpoint 365|spreadsheet|worksheet|formula bar|cell reference|pivot table|slide show|transitions? tab|animations? tab|table of authorities|hidden column|wrap text|conditional formatting|mail merge)\b/i,
            /\b(in ms-exce[!l]|between two columms is an indicator that we have hidden a column|workbook in excel|alignment.*options? in microsoft word)\b/i,
            /\b(in\s+excel|countif|countblank|sumif|excel\s+tool|freeze\s+panes|remove\s+duplicates|during\s+a\s+presentation|placeholders|slide\s+master|section\s+break|page\s+orientation|margin\s+settings|autocorrect|normal\s+style|direct\s+formatting|format\s+painter|heading\s+font\s+size)\b/i,
          ],
        },
        {
          id: 'networking_internet',
          name: 'Networking & Internet',
          description: 'LAN, WAN, TCP/IP, browsers, search engines, and email protocols',
          keywords: [
            'lan',
            'wan',
            'man',
            'wlan',
            'ip address',
            'http',
            'https',
            'browser',
            'protocol',
            'smtp',
            'dns',
            'tcp/ip',
            'ftp',
            'modem',
            'router',
            'switch',
            'search engine',
            'email',
            'pop3',
            'imap',
            'url',
            'domain',
            'topology',
          ],
          patterns: [
            /\b(local area network|\blan\b|wide area network|\bwan\b|\bman\b|tcp\/ip|ip address|ipv4|ipv6|subnet|domain name system|\bdns\b|hypertext transfer protocol|\bhttp\b|\bhttps\b|file transfer protocol|\bftp\b|simple mail transfer protocol|\bsmtp\b|pop3|imap|modem|router|network switch|network topology|star topology|bus topology|ring topology)\b/i,
            /\b(web browser|search engine|web page|uniform resource locator|\burl\b|world wide web|\bwww\b|email header|electronic mail|first search engine)\b/i,
            /\b(net banking is also known as|sending data or a file from your computer on the internet|html markup code|style the html markup|bcc field in email|difference between broadband and dial-up|smiley or emoji.*instant messaging|e-commerce model.*amazon)\b/i,
            /\b(osi\s+model|network\s+layer|data\s+link\s+layer|transport\s+layer|session\s+layer|routing\s+packets|logical\s+addressing)\b/i,
          ],
        },
        {
          id: 'cybersecurity',
          name: 'Cybersecurity',
          description: 'Viruses, malware, firewalls, phishing, and security practices',
          keywords: [
            'virus',
            'malware',
            'trojan',
            'phishing',
            'firewall',
            'ransomware',
            'cyber attack',
            'spyware',
            'worm',
            'adware',
            'antivirus',
            'encryption',
            'decryption',
            'authentication',
            'hacker',
          ],
          patterns: [
            /\b(computer virus|malicious software|malware|trojan horse|ransomware|spyware|worms?|phishing|firewall operates|types of firewall|denial of service|dos attack|brute force|cyber ?security|unauthorized access|anti-?virus|cryptography|symmetric encryption)\b/i,
            /\b(types of hackers, also known as crackers|hack to gain unauthorised)\b/i,
            /\b(encryption\s+for\s+data|data\s+in\s+transit|unreadable\s+to\s+attackers|data\s+at\s+rest)\b/i,
          ],
        },
      ],
    },
    {
      id: 'descriptive_writing',
      name: 'Descriptive Writing',
      sectionAliases: [
        'descriptive',
        'essay',
        'letter',
        'essay writing',
        'letter writing',
        'application writing',
        'question 1: essay writing',
        'question 2: letter / application writing',
      ],
      topics: [
        {
          id: 'essay_writing',
          name: 'Essay Writing',
          description: 'Essay composition on socioeconomic, constitutional, cultural, and environmental topics',
          keywords: ['essay', 'word limit', 'write an essay', 'essay writing'],
          patterns: [
            /\b(write an essay|essay on the following|essay writing)\b/i,
          ],
        },
        {
          id: 'letter_application_writing',
          name: 'Letter & Application Writing',
          description: 'Formal and informal letters, official applications, and grievances',
          keywords: ['letter', 'application', 'write a letter', 'grievance', 'municipal', 'collector'],
          patterns: [
            /\b(write a letter|letter to the|application writing|write an application)\b/i,
          ],
        },
      ],
    },
  ],
};

// ── Built-in GATE Taxonomy ──────────────────────────────────────────────────

import {
  GATE_23_DISCIPLINE_SUBJECTS,
  GATE_DISCIPLINE_METADATA,
} from './gateDisciplineTaxonomies';

export const GATE_TAXONOMY: ExamTaxonomy = {
  examId: 'gate',
  examName: 'GATE',
  subjects: [
    {
      id: 'general_aptitude',
      name: 'General Aptitude',
      sectionAliases: ['general aptitude', 'ga', 'part a', 'common'],
      topics: [
        {
          id: 'verbal_aptitude',
          name: 'Verbal Aptitude',
          description: 'English grammar, vocabulary, reading comprehension, narrative sequencing',
          keywords: [
            'grammar',
            'vocabulary',
            'idiom',
            'comprehension',
            'sentence',
            'verbal',
            'synonym',
            'antonym',
            'spelling',
            'phrase',
            'meaning',
            'narrative',
            'passage',
            'preposition',
            'clause',
            'conjunction',
            'tense',
          ],
          patterns: [
            /\b(most appropriate (?:word|option|meaning|synonym|antonym))\b/i,
            /\b(creates a coherent narrative|sentence sequence|narrative sequencing)\b/i,
            /\b(by word meaning|opposite in meaning|similar in meaning)\b/i,
            /\b(fill in the blank|grammatically correct|grammatically incorrect)\b/i,
            /\b(passage implies|inferred from the passage|according to the passage)\b/i,
            /\b(based (?:only )?on the above (?:passage|information|text)|can be (?:logically )?inferred|inferred with certainty|inference from (?:the|the above)? passage)\b/i,
            /\b(sentence completion|appropriate word|choose the word)\b/i,
            /:\s*_{3,}\s*:\s*:/,
            /_{3,}/,
            /\b(underlined word|meaning of the phrase)\b/i,
            /\b(Column-I|Column-II|statements made by|responses given by|match the dialogue)\b/i,
          ],
        },
        {
          id: 'quantitative_aptitude',
          name: 'Quantitative Aptitude',
          description: 'Data interpretation, numerical estimation, ratios, percentages, probability, series, algebra',
          keywords: [
            'percentage',
            'ratio',
            'graph',
            'chart',
            'probability',
            'logarithm',
            'numerical',
            'fraction',
            'discount',
            'profit',
            'loss',
            'interest',
            'speed',
            'distance',
            'time',
            'work',
            'sequence',
            'series',
            'integers',
            'natural numbers',
            'algebraic',
            'polynomial',
            'arithmetic',
            'geometric',
            'average',
            'mean',
            'median',
            'prime number',
            'divisible',
            'remainder',
            'equation',
            'parallelogram',
            'triangle',
            'rectangle',
            'quadrilateral',
            'circle',
            'radius',
            'coefficient',
            'function',
          ],
          patterns: [
            /\b(series of (?:natural )?numbers|recurrence relation|arithmetic progression|geometric progression)\b/i,
            /\b(probability of|fair die|fair coin|tossed|permutation|combination)\b/i,
            /\b(profit and loss|simple interest|compound interest|percentage increase|percentage decrease)\b/i,
            /\b(speed of|distance traveled|train crosses|work done|rate of interest)\b/i,
            /\b(ratio of|proportional to|proportions|inversely proportional)\b/i,
            /\b(values of [a-z] and [a-z]|real values of|positive integer|natural number)\b/i,
            /\b(data interpretation|bar chart|pie chart|line graph)\b/i,
            /\b(parallelogram|trapezium|quadrilateral|rhombus|hypotenuse|perimeter|semicircle|circumference)\b/i,
            /\b(coefficient of|polynomial|roots of (?:the )?equation|quadratic equation|binomial theorem)\b/i,
            /\b(functions? of time|functions? of natural numbers|rate of (?:increase|growth))\b/i,
            /\b(digital image|pixel intensities|number of pixels)\b/i,
            /\b(expressed as a function of|function of their age|direct variation|indirect variation)\b/i,
            /\b(real variable [a-z] satisfies|3\^\{|indices and surds|value of \\\(?\\frac)\b/i,
            /\b(patients per shift|consulting Dr\.|past [0-9]+ shifts|amount (?:she|he) earns)\b/i,
            /[0-9]+\s*%\s*of\b/i,
          ],
        },
        {
          id: 'analytical_spatial',
          name: 'Analytical & Spatial Aptitude',
          description: 'Logic deduction, analogies, spatial transformations, paper folding, cubes, patterns',
          keywords: [
            'spatial',
            'paper folding',
            'deduction',
            'analogy',
            'shapes',
            'pattern',
            'rotation',
            'reflection',
            'symmetry',
            'cube',
            'mirror',
            'transformation',
            'arrangement',
            'seating',
            'tiling',
            'tessellation',
            'polygon',
          ],
          patterns: [
            /\b(transformation of the (?:2|3)-dimensional figure|reflection|rotation|mirror image)\b/i,
            /\b(paper folding|folded and unfolded|cube|cubes|dice|face opposite)\b/i,
            /\b(3-dimensional object|2-dimensional figure|surface of a smooth)\b/i,
            /\b(which of the following (?:statements )?(?:is|are) true|logical deduction|syllogism)\b/i,
            /\b(conclude that|valid conclusion|argument|assumptions)\b/i,
            /\b(all [a-z]+ are [a-z]+|no [a-z]+ is [a-z]+|some [a-z]+ are [a-z]+)\b/i,
            /\b(tile|tiling|tessellation|flat plane|regular polygon|pentagon|hexagonal?)\b/i,
          ],
        },
      ],
    },
    {
      id: 'engineering_mathematics',
      name: 'Engineering Mathematics',
      sectionAliases: ['engineering mathematics', 'maths', 'mathematics', 'math'],
      topics: [
        {
          id: 'linear_algebra',
          name: 'Linear Algebra',
          description: 'Matrices, determinants, eigenvalues, eigenvectors, systems of linear equations, rank',
          keywords: [
            'matrix',
            'matrices',
            'determinant',
            'determinants',
            'eigenvalue',
            'eigenvalues',
            'eigenvector',
            'eigenvectors',
            'linear algebra',
            'rank',
            'null space',
            'vector space',
            'linear system',
            'orthogonal matrix',
            'symmetric matrix',
            'non-trivial',
            'linearly dependent',
            'linearly independent',
            'coplanar',
          ],
          patterns: [
            /\b(eigenvalues?|eigenvectors?|determinants?|det\([A-Z]\)|rank of the matrix|system of linear equations|system of equations|adjacency matrix)\b/i,
            /\b(characteristic equation|invertible matrix|singular matrix|null space|basis of|non-trivial solutions?)\b/i,
            /\b(coplanar|scalar triple product|linearly (?:dependent|independent) vectors?|dot product|cross product)\b/i,
            /[⎡⎣⎢⎤⎦⎥]|\\det\b|\bdet\s*\([A-Z]\b/i,
          ],
        },
        {
          id: 'calculus',
          name: 'Calculus & Vector Calculus',
          description: 'Limits, continuity, partial derivatives, maxima & minima, definite integrals, vector calculus',
          keywords: [
            'calculus',
            'limit',
            'continuity',
            'derivative',
            'integral',
            'integration',
            'maxima',
            'minima',
            'gradient',
            'divergence',
            'curl',
            'directional derivative',
            'taylor series',
            'scalar field',
            'monotonic',
            'continuous',
            'rate of change',
          ],
          patterns: [
            /\b(real-valued function|maxima and minima|maximum value of|minimum value of|function has a (?:minimum|maximum)|taylor(?:'s)? series)\b/i,
            /\b(directional derivative|divergence of|curl of|vector field|gradient of|stokes|divergence theorem|scalar field|largest rate of change)\b/i,
            /\b(monotonic and continuous|only one root in the interval|intermediate value theorem)\b/i,
            /\b(differen[-\s]*tiable|differentiability|continuous and differentiable)\b/i,
            /\b(derivative of f|k\^\{?th\}? derivative|f\s*\^\s*\{?\s*\(k\)\s*\}?|f\s*\^\s*\{?\s*\(100\)\s*\}?)\b/i,
            /\b(lim\s+[a-z]\s*→|lim\s*_{|limit of (?:the )?function|lim\s*t\^?2)\b/i,
            /(\|f\(x\)\s*-\s*f\(y\)\||f\(1\)\s*-\s*f\(0\)|mean value theorem)\b/i,
            /\\lim_\{/i,
            /\b(definite integral|improper integral)\b/i,
          ],
        },
        {
          id: 'differential_equations',
          name: 'Differential Equations',
          description: 'First order ODEs, Cauchy-Euler equations, higher order linear ODEs, Laplace transforms, PDEs',
          keywords: [
            'differential equation',
            'ode',
            'pde',
            'cauchy-euler',
            'euler-cauchy',
            'initial condition',
            'boundary condition',
            'laplace transform',
            'general solution',
            'particular integral',
            'dy/dx',
          ],
          patterns: [
            /\b(differential equation|cauchy-euler|euler-cauchy|initial conditions?|boundary value problem|homogeneous linear)\b/i,
            /\b(laplace transform|general solution|particular integral|complementary function|dy\/dx)\b/i,
            /\\frac\{dy\}\{dx\}/i,
            /\\frac\{d\^?\{?2\}?y\}\{dx\^?\{?2\}?\}/i,
          ],
        },
        {
          id: 'probability_statistics',
          name: 'Probability & Statistics',
          description: 'Random variables, distributions (Poisson, Normal, Binomial), mean, variance, Bayes theorem',
          keywords: [
            'probability',
            'random variable',
            'distribution',
            'poisson',
            'normal distribution',
            'binomial',
            'exponential distribution',
            'variance',
            'covariance',
            'bayes',
            'expectation',
            'fair coin',
            'tossed',
            'independent events',
          ],
          patterns: [
            /\b(random variable|probability density function|probability mass function|cumulative distribution)\b/i,
            /\b(poisson distribution|normal distribution|exponential distribution|bayes(?:'s)? theorem|expected value)\b/i,
            /\b(random experiment|fair coins?|tossed|conditional probability|independent events?|prob\([a-z]\s*\|\s*[a-z]\))\b/i,
          ],
        },
        {
          id: 'discrete_mathematics',
          name: 'Discrete Mathematics',
          description: 'Propositional and predicate logic, sets, relations, functions, graph theory, combinatorics',
          keywords: [
            'discrete mathematics',
            'propositional logic',
            'predicate',
            'truth table',
            'tautology',
            'lattice',
            'partial order',
            'equivalence relation',
            'graph theory',
            'vertex',
            'vertices',
            'edge',
            'edges',
            'coloring',
            'isomorphism',
            'planar',
            'combinatorics',
            'recurrence relation',
            'surjective',
            'injective',
            'bijective',
            'onto',
            'one-to-one',
            'binary operation',
            'group',
            'subset',
          ],
          patterns: [
            /\b(propositional logic|predicate logic|first-order logic|truth table|tautology|quantifier|\bforall\b|\bexists\b)\b/i,
            /\b(propositional statements?|propositions?|\\neg\s*[pqr]|S_\{?[123]\}?\s*:\s*[pqr]|p\s*→\s*q)\b/i,
            /\b(recurrence relation|lucas sequence|fibonacci sequence|generating function|partial order|lattice)\b/i,
            /\b(planar graph|graph with vertices|chromatic number|vertex coloring|spanning tree|isomorphic)\b/i,
            /\b(surjective|injective|bijective|onto function|one-to-one function|equivalence relation|equivalence classes?)\b/i,
            /\b(binary operation|is a group|abelian group|algebraic structure|identity element|inverse element)\b/i,
            /\b(subsets? of|permutations?|combinations?|\\binom\{|\bcombinatorics\b|\bcardinality\b)\b/i,
          ],
        },
        {
          id: 'numerical_methods',
          name: 'Numerical Methods',
          description: 'Newton-Raphson, trapezoidal & Simpson rules, Runge-Kutta, numerical integration & root finding',
          keywords: [
            'newton-raphson',
            'trapezoidal rule',
            'simpson',
            'runge-kutta',
            'euler method',
            'numerical method',
            'bisection method',
          ],
          patterns: [
            /\b(newton-raphson|trapezoidal rule|simpson(?:'s)? rule|runge-kutta|bisection method|euler(?:'s)? method|secant method)\b/i,
          ],
        },
      ],
    },
    {
      id: 'computer_science',
      name: 'Computer Science & Information Technology',
      sectionAliases: [
        'computer science',
        'information technology',
        'cs',
        'cs_core',
        'cs-core',
        'cse',
        'it',
        'computer science & information technology',
      ],
      topics: [
        {
          id: 'digital_logic',
          name: 'Digital Logic',
          description: 'Boolean algebra, combinational and sequential circuits, minimization, multiplexers, flip-flops',
          keywords: [
            'boolean',
            'k-map',
            'multiplexer',
            'decoder',
            'encoder',
            'flip-flop',
            'flip-flops',
            'counter',
            'adder',
            'register',
            'logic gate',
            'combinational',
            'sequential',
            'two\'s complement',
            'radix',
            'radix-4',
            'radix-5',
            'clock input',
          ],
          patterns: [
            /\b(multiplexer|demultiplexer|flip-flops?|boolean (?:algebra|function|expression)|k-map|karnaugh)\b/i,
            /\b(logic gates?|2-input multiplexer|sequential (?:digital )?circuit|combinational circuit|two's complement)\b/i,
            /\b(radix-[0-9]+|radix\b|base-[0-9]+|number systems?|binary representation|clkin|clock input)\b/i,
          ],
        },
        {
          id: 'computer_organization',
          name: 'Computer Organization & Architecture',
          description: 'Machine instructions, pipelining, hazards, memory hierarchy (cache, virtual memory), I/O interface',
          keywords: [
            'instruction',
            'addressing mode',
            'pipeline',
            'pipelining',
            'hazard',
            'cache',
            'cache memory',
            'associative',
            'direct mapped',
            'hit ratio',
            'miss penalty',
            'tlb',
            'virtual memory',
            'interrupt',
            'dma',
            'datapath',
            'alu',
            'ieee-754',
            'floating point',
            'assembly',
            'polling',
            'keystroke',
            'operands',
          ],
          patterns: [
            /\b(pipelined? processor|pipeline hazard|instruction pipelining|clock cycles per instruction|cpi)\b/i,
            /\b(cache memory|cache hit|cache miss|direct-mapped cache|set-associative cache|block size|tag bits)\b/i,
            /\b(addressing modes?|machine instruction|interrupt service|dma transfer|virtual memory|tlb)\b/i,
            /\b(ieee-754|floating[- ]point|single precision|double precision|assembly (?:code|instruction)|operands?|polling|keystroke)\b/i,
          ],
        },
        {
          id: 'programming_data_structures',
          name: 'Programming & Data Structures',
          description: 'Programming in C, recursion, arrays, stacks, queues, linked lists, trees, binary heaps, hashing',
          keywords: [
            'c program',
            'pointer',
            'recursion',
            'recursive',
            'array',
            'linked list',
            'stack',
            'queue',
            'binary tree',
            'binary search tree',
            'bst',
            'heap',
            'max-heap',
            'min-heap',
            'hash table',
            'hash function',
            'hashing',
            'avl tree',
            'b-tree',
            'ansi-c',
            '#include',
            'static int',
            'printf',
          ],
          patterns: [
            /\b(consider the following (?:c|program|function|code)|pointer|struct|malloc|recursive function)\b/i,
            /\b(binary search tree|singly-linked list|doubly-linked list|hash table|max-heap|min-heap|bst)\b/i,
            /\b(pre-order|in-order|post-order|breadth-first|depth-first|tree traversal|avl tree|b-tree)\b/i,
            /(?:#include\s*<stdio\.h>|\b(ansi-c|printf|static int|main\(\))\b)/i,
          ],
        },
        {
          id: 'algorithms',
          name: 'Algorithms',
          description: 'Searching, sorting, asymptotic complexity, greedy, dynamic programming, divide-and-conquer, graph algorithms',
          keywords: [
            'algorithm',
            'asymptotic',
            'time complexity',
            'space complexity',
            'big-o',
            'divide and conquer',
            'dynamic programming',
            'greedy',
            'dijkstra',
            'bellman-ford',
            'floyd-warshall',
            'kruskal',
            'prim',
            'dfs',
            'bfs',
            'sorting',
            'quicksort',
            'mergesort',
            'np-complete',
            'np-hard',
            'pseudocode',
          ],
          patterns: [
            /\b(time complexity|space complexity|asymptotic notation|worst-case|best-case|average-case)\b/i,
            /\b(dynamic programming|greedy algorithm|divide and conquer|minimum spanning tree)\b/i,
            /\b(shortest path|dijkstra|bellman-ford|floyd-warshall|quicksort|merge sort|np-complete|np-hard)\b/i,
            /\b(pseudocode|while n > 1|for i = 1 to|recurrence relation)\b/i,
            /(?:\\in|is in)\s*(?:\\[a-zA-Z]+|\(?)[OΘΩωo]\(/i,
            /(?:f|g)_[0-9]?\(n\)\s*\\in/i,
          ],
        },
        {
          id: 'theory_of_computation',
          name: 'Theory of Computation',
          description: 'Regular expressions, finite automata (DFA/NFA), context-free grammars, pushdown automata, Turing machines',
          keywords: [
            'automaton',
            'automata',
            'dfa',
            'nfa',
            'regular language',
            'regular expression',
            'context-free',
            'cfg',
            'pda',
            'pushdown',
            'turing machine',
            'undecidable',
            'halting problem',
            'pumping lemma',
            'chomsky',
          ],
          patterns: [
            /\b(deterministic finite(?:-state)? automaton|dfa|nfa|finite automata|pushdown automat(?:a|on))\b/i,
            /\b(regular languages?|context-free (?:languages?|grammars?)|turing machines?|undecidable problems?)\b/i,
            /\b(pumping lemma|chomsky hierarchy|decidab(?:le|ility)|halting problem)\b/i,
          ],
        },
        {
          id: 'compiler_design',
          name: 'Compiler Design',
          description: 'Lexical analysis, parsing (LL, LR), syntax-directed translation, intermediate code, code optimization',
          keywords: [
            'compiler',
            'lexical',
            'token',
            'parsing',
            'parser',
            'll(1)',
            'lr(0)',
            'slr',
            'clr',
            'lalr',
            'syntax directed',
            'sdt',
            'intermediate code',
            'three address code',
            'basic block',
            'control flow graph',
            'live variable',
          ],
          patterns: [
            /\b(lexical (?:analyzer|token|analysis)|syntax-directed translation|sdt|syntax tree)\b/i,
            /\b(bottom-up parser|top-down parser|shift-reduce|ll\(1\)|lr\(0\)|slr|lalr|lr\(1\))\b/i,
            /\b(front-end and back-end of a compiler|intermediate code|three-address code|control flow graph|basic block|liveness)\b/i,
          ],
        },
        {
          id: 'operating_systems',
          name: 'Operating Systems',
          aliases: ['operating_system'],
          description: 'Processes, threads, CPU scheduling, synchronization, deadlocks, memory management (paging, virtual memory)',
          keywords: [
            'operating system',
            'process',
            'thread',
            'threads',
            'context switch',
            'fork',
            'semaphore',
            'mutex',
            'synchronization',
            'critical section',
            'deadlock',
            'banker',
            'cpu scheduling',
            'round robin',
            'shortest job first',
            'paging',
            'segmentation',
            'page replacement',
            'fifo',
            'lru',
            'thrashing',
            'virtual addressing',
            'page table',
          ],
          patterns: [
            /\b(cpu scheduling|round-robin|shortest remaining time|context switch|process synchronization)\b/i,
            /\b(page replacement|lru|fifo|page fault|demand paging|virtual memory|thrashing)\b/i,
            /\b(deadlock (?:prevention|detection|avoidance)|banker(?:'s)? algorithm|critical section|semaphore|mutex)\b/i,
            /\b(system calls?|fork\(\)|inter-process communication|threads?|starvation)\b/i,
            /\b(virtual addressing|virtual to physical|page tables?|multi-level page|page size|frame size|inverted page table)\b/i,
          ],
        },
        {
          id: 'databases',
          name: 'Databases',
          description: 'Relational model, relational algebra, SQL, normal forms, transactions, concurrency control, B+ trees',
          keywords: [
            'database',
            'dbms',
            'relational',
            'relation',
            'relational algebra',
            'sql',
            'query',
            'primary key',
            'foreign key',
            'functional dependency',
            'normalization',
            'bcnf',
            '3nf',
            '2nf',
            'transaction',
            'acid',
            'serializability',
            'two-phase locking',
            '2pl',
            'b+ tree',
            'indexing',
          ],
          patterns: [
            /\b(relational (?:model|database|algebra)|tuple relational calculus|functional dependenc(?:y|ies))\b/i,
            /\b(normal form|bcnf|3nf|lossless decomposition|dependency preserving)\b/i,
            /\b(serializable schedule|conflict serializable|two-phase locking|acid properties|b\+ tree)\b/i,
            /\b(sql query|select\s+.*\s+from\b|foreign key|candidate key|degree \(or arity\))\b/i,
          ],
        },
        {
          id: 'computer_networks',
          name: 'Computer Networks',
          description: 'Layering, data link protocols, IP addressing, routing algorithms, TCP/UDP, congestion control, sockets',
          keywords: [
            'network',
            'osi',
            'tcp',
            'udp',
            'ip',
            'ipv4',
            'ipv6',
            'packet',
            'router',
            'routing',
            'hop',
            'subnet',
            'cidr',
            'sliding window',
            'go-back-n',
            'selective repeat',
            'stop-and-wait',
            'csma',
            'ethernet',
            'socket',
            'dns',
            'http',
            'smtp',
            'congestion control',
            'flow control',
            'ospf',
            'bgp',
          ],
          patterns: [
            /\b(stop-and-wait|sliding window protocol|selective repeat|go-back-n)\b/i,
            /\b(ospf|bgp|distance vector routing|link state routing|subnet mask|cidr)\b/i,
            /\b(tcp header|congestion window|three-way handshake|transmission control protocol)\b/i,
            /\b(data link layer|transport layer|network layer|application layer|mac address|socket)\b/i,
          ],
        },
      ],
    },
    {
      id: 'aerospace_engineering',
      name: 'Aerospace Engineering',
      sectionAliases: ['aerospace engineering', 'aerospace', 'ae', 'ae_core', 'ae-core'],
      topics: [
        {
          id: 'flight_mechanics',
          name: 'Flight Mechanics & Aircraft Performance',
          description: 'Atmosphere (ISA), airplane performance, static stability, dynamic stability, control surfaces',
          keywords: [
            'atmosphere',
            'isa',
            'geopotential',
            'climb',
            'cruise',
            'endurance',
            'range',
            'take-off',
            'landing',
            'glide',
            'drag polar',
            'thrust required',
            'static stability',
            'neutral point',
            'static margin',
            'elevator',
            'rudder',
            'aileron',
            'phugoid',
            'pitching moment',
            'angle of attack',
            'v-n diagram',
            'runway',
            'arresting cable',
            'cruising',
          ],
          patterns: [
            /\b(international standard atmosphere|isa|geopotential altitude|temperature gradient)\b/i,
            /\b(static stability|neutral point|static margin|longitudinal stability|dynamic stability)\b/i,
            /\b(drag polar|lift-to-drag ratio|climb angle|maximum range|maximum endurance|glide)\b/i,
            /\b(pitching moment|angle of attack|v-n diagram|flight loading|runway|landing|arresting cable|cruising speed)\b/i,
          ],
        },
        {
          id: 'aerodynamics',
          name: 'Aerodynamics & Compressible Flow',
          description: 'Airfoil and wing theory, potential flow, boundary layers, shocks, expansion fans, supersonic flow',
          keywords: [
            'aerodynamics',
            'airfoil',
            'wing',
            'lift',
            'drag',
            'induced drag',
            'circulation',
            'vortex',
            'mach number',
            'shock wave',
            'normal shock',
            'oblique shock',
            'prandtl-meyer',
            'expansion fan',
            'boundary layer',
            'compressible',
            'subsonic',
            'supersonic',
            'potential flow',
            'uniform stream',
            'line source',
            'enstrophy',
            'vorticity',
            'speed of sound',
            'free stream',
          ],
          patterns: [
            /\b(mach number|normal shock|oblique shock|expansion fan|prandtl-meyer)\b/i,
            /\b(lift coefficient|drag coefficient|induced drag|kutta-joukowski|circulation|airfoil section)\b/i,
            /\b(boundary layer thickness|blasius|skin friction|compressible flow|vortex)\b/i,
            /\b(potential flow|uniform stream|line sources?|enstrophy|vorticity|speed of sound|free stream (?:density|velocity))\b/i,
          ],
        },
        {
          id: 'aircraft_structures',
          name: 'Aircraft Structures & Vibrations',
          description: 'Strength of materials, thin-walled beams, shear center, buckling, wing vibrations, aeroelasticity',
          keywords: [
            'stress',
            'strain',
            'beam',
            'bending',
            'torsion',
            'shear center',
            'shear flow',
            'buckling',
            'vibration',
            'vibrations',
            'natural frequency',
            'stiffness',
            'degree of freedom',
            'dof',
            'flutter',
            'divergence',
            'aeroelasticity',
            'principal stress',
            'state of stress',
            'circular shaft',
            'cantilever beam',
            'uniformly distributed load',
            'spring-mass-damper',
            'damping ratio',
            'pressure vessel',
            'thin-walled',
          ],
          patterns: [
            /\b(wing vibrations?|idealized wing|degrees? of freedom|natural frequency|shear center)\b/i,
            /\b(shear flow|thin-walled (?:beam|cylindrical|pressure vessel)|euler-bernoulli|buckling load|aeroelastic divergence|flutter)\b/i,
            /\b(principal stress|state of stress|mohr'?s circle|circular shaft|cantilever beam|moment reaction|uniformly distributed load|pin joints?|spring-mass-damper|viscous damping)\b/i,
          ],
        },
        {
          id: 'propulsion',
          name: 'Propulsion & Gas Turbines',
          description: 'Gas turbine engines, ramjet, scramjet, nozzles, diffusers, combustors, rocket propulsion',
          keywords: [
            'propulsion',
            'ramjet',
            'scramjet',
            'turbojet',
            'turbofan',
            'combustor',
            'nozzle',
            'diffuser',
            'compressor',
            'turbine',
            'thrust',
            'specific impulse',
            'rocket',
            'propellant',
            'stage',
            'stagnation enthalpy',
            'impeller',
            'propulsive efficiency',
            'jet exhaust',
            'power coefficient',
            'flow coefficient',
          ],
          patterns: [
            /\b(scramjet|ramjet|turbojet|turbofan|gas turbine engine|combustor|nozzle)\b/i,
            /\b(specific impulse|thrust coefficient|convergent-divergent nozzle|stagnation temperature|stagnation enthalpy)\b/i,
            /\b(rocket propulsion|solid propellant|liquid rocket|multi-stage rocket|propellant mass)\b/i,
            /\b(centrifugal (?:air )?compressor|propulsive efficiency|jet exhaust|power coefficient|flow coefficient|impeller)\b/i,
          ],
        },
        {
          id: 'space_dynamics',
          name: 'Space Dynamics & Orbital Mechanics',
          description: 'Central force motion, Kepler laws, orbital transfer (Hohmann), orbital elements, escape velocity',
          keywords: [
            'orbit',
            'orbital',
            'kepler',
            'hohmann',
            'central force',
            'escape velocity',
            'periapsis',
            'apoapsis',
            'apogee',
            'perigee',
            'eccentricity',
            'inclination',
            'semi-major axis',
            'satellite',
            'spacecraft',
            'space vehicle',
            'deceleration',
            'atmospheric entry',
          ],
          patterns: [
            /\b(kepler(?:'s)? (?:first|second|third|laws?)|hohmann transfer|orbital period|escape velocity)\b/i,
            /\b(central force motion|semi-major axis|apogee and perigee|orbital plane|periapsis|apoapsis)\b/i,
            /\b(space vehicle|atmospheric entry|re-entry|entry trajectory)\b/i,
          ],
        },
      ],
    },
    {
      id: 'mechanical_engineering',
      name: 'Mechanical Engineering',
      sectionAliases: ['mechanical engineering', 'mechanical', 'me', 'me_core', 'me-core'],
      topics: [
        {
          id: 'engineering_mechanics_som',
          name: 'Mechanics & Strength of Materials',
          aliases: ['applied_mechanics_design'],
          description: 'Trusses, stress, strain, Mohr circle, bending moment, shear force, torsion, columns',
          keywords: ['stress', 'strain', 'mohr circle', 'bending moment', 'shear force', 'torsion', 'column', 'deflection'],
          patterns: [
            /\b(stress|strain|mohr'?s circle|bending moment|shear force|torsion|cantilever beam|flexural rigidity|truss(?:es)?|pin joints?|endurance limit|s-n curve|buckling)\b/i,
          ],
        },
        {
          id: 'theory_of_machines_vibrations',
          name: 'Theory of Machines & Vibrations',
          description: 'Mechanisms, cams, gears, flywheels, governors, balancing, single-degree vibrations',
          keywords: ['gear', 'cam', 'flywheel', 'governor', 'vibration', 'damping', 'critical speed', 'natural frequency'],
          patterns: [
            /\b(gears?|cams?|flywheel|governor|vibrations?|damping|natural frequency|degrees? of freedom|spring-mass|resonance)\b/i,
          ],
        },
        {
          id: 'fluid_mechanics_turbomachinery',
          name: 'Fluid Mechanics & Turbomachinery',
          aliases: ['fluid_mechanics_thermal'],
          description: 'Fluid statics, Bernoulli equation, viscous flow, laminar/turbulent, boundary layers, pumps, turbines',
          keywords: ['fluid', 'bernoulli', 'viscosity', 'reynolds', 'boundary layer', 'pelton', 'francis', 'centrifugal pump'],
          patterns: [
            /\b(fluid statics|bernoulli|viscosity|reynolds number|boundary layer|laminar|turbulent|flow over a flat plate|centrifugal pump|pelton|francis|darcy)\b/i,
          ],
        },
        {
          id: 'thermodynamics_heat_transfer',
          name: 'Thermodynamics & Heat Transfer',
          description: 'Laws of thermodynamics, cycles (Carnot, Rankine, Otto, Diesel, Brayton), conduction, convection, radiation',
          keywords: ['thermodynamics', 'entropy', 'enthalpy', 'carnot', 'rankine', 'conduction', 'convection', 'radiation', 'nusselt'],
          patterns: [
            /\b(thermodynamics?|entropy|enthalpy|carnot|rankine|brayton|otto cycle|diesel cycle|heat transfer|conduction|convection|radiation|isentropic flow|heat exchanger|lmtd|nusselt)\b/i,
          ],
        },
        {
          id: 'manufacturing_materials',
          name: 'Manufacturing & Materials',
          description: 'Casting, forming, joining, welding, machining, metrology, crystal structures, heat treatment',
          keywords: ['casting', 'welding', 'machining', 'forming', 'lathe', 'milling', 'metrology', 'iron-carbon', 'hardness'],
          patterns: [
            /\b(casting|welding|machining|lathe|milling|cutting tool|taylor(?:'s)? tool life|sheet metal|fixture|iron-carbon|crystal structure|metrology)\b/i,
          ],
        },
        {
          id: 'industrial_engineering',
          name: 'Industrial Engineering & Operations Research',
          description: 'Linear programming, simplex, transport, queuing theory, inventory control, forecasting, PERT/CPM',
          keywords: ['linear programming', 'simplex', 'inventory', 'queuing', 'pert', 'cpm', 'forecasting', 'breakeven'],
          patterns: [
            /\b(linear programming|simplex|economic order quantity|eoq|inventory control|queuing theory|pert|cpm|forecasting|transportation problem|breakeven)\b/i,
          ],
        },
      ],
    },
    {
      id: 'electrical_engineering',
      name: 'Electrical Engineering',
      sectionAliases: ['electrical engineering', 'electrical', 'ee', 'ee_core', 'ee-core'],
      topics: [
        {
          id: 'electric_circuits',
          name: 'Electric Circuits & Networks',
          description: 'KCL, KVL, network theorems, transient analysis, AC sinusoidal steady-state, two-port networks',
          keywords: ['thevenin', 'norton', 'kcl', 'kvl', 'superposition', 'impedance', 'transient', 'two-port', 'rlc'],
          patterns: [
            /\b(thevenin|norton|kcl|kvl|superposition|impedance|transient|two-port|rlc circuit|phasor|nodal analysis|mesh analysis)\b/i,
          ],
        },
        {
          id: 'signals_systems',
          name: 'Signals & Systems',
          description: 'LTI systems, Fourier series, Fourier transform, Laplace transform, z-transform, sampling theorem',
          keywords: ['lti system', 'fourier', 'laplace', 'z-transform', 'sampling', 'convolution', 'impulse response'],
          patterns: [
            /\b(lti system|fourier (?:series|transform)|laplace transform|z-transform|sampling (?:theorem|rate)|convolution|impulse response)\b/i,
          ],
        },
        {
          id: 'electrical_machines',
          name: 'Electrical Machines',
          description: 'Transformers, DC machines, induction machines, synchronous machines',
          keywords: ['transformer', 'induction motor', 'synchronous motor', 'dc motor', 'rotor', 'stator', 'torque-speed'],
          patterns: [
            /\b(transformer|induction motor|synchronous (?:motor|generator|machine)|dc (?:motor|machine|generator)|rotor|stator|slip ring)\b/i,
          ],
        },
        {
          id: 'power_systems',
          name: 'Power Systems',
          description: 'Power generation, transmission line models, load flow, fault analysis, power system protection',
          keywords: ['power system', 'transmission line', 'load flow', 'fault', 'bus matrix', 'circuit breaker', 'relay'],
          patterns: [
            /\b(power system|transmission line|load flow|bus (?:matrix|admittance)|circuit breaker|relay|fault analysis|surge impedance)\b/i,
          ],
        },
        {
          id: 'control_systems',
          name: 'Control Systems',
          description: 'Transfer functions, root locus, Routh-Hurwitz, Bode plot, Nyquist plot, state space representations',
          keywords: ['transfer function', 'root locus', 'bode plot', 'nyquist', 'state space', 'routh-hurwitz', 'pid controller'],
          patterns: [
            /\b(transfer function|root locus|bode plot|nyquist (?:plot|criterion)|state space|routh-hurwitz|gain margin|phase margin|pid controller)\b/i,
          ],
        },
        {
          id: 'power_electronics',
          name: 'Power Electronics',
          description: 'Diodes, SCR, MOSFET, IGBT, rectifiers, inverters, choppers, buck/boost converters',
          keywords: ['inverter', 'converter', 'rectifier', 'thyristor', 'chopper', 'buck', 'boost', 'duty cycle'],
          patterns: [
            /\b(power electronics|inverter|converter|rectifier|thyristor|scr|chopper|buck converter|boost converter|duty cycle|mosfet|igbt)\b/i,
          ],
        },
        {
          id: 'analog_digital_electronics',
          name: 'Analog & Digital Electronics',
          aliases: ['ee_analog_digital_electronics'],
          description: 'Op-amps, diode/BJT/MOSFET circuits, Boolean algebra, combinational and sequential logic',
          keywords: ['op-amp', 'diode', 'bjt', 'mosfet', 'flip-flop', 'boolean', 'k-map', 'adc', 'dac'],
        },
        {
          id: 'electromagnetic_fields',
          name: 'Electromagnetic Fields',
          aliases: ['ee_electromagnetic_fields'],
          description: 'Electrostatics, magnetostatics, Maxwell equations, boundary conditions, inductance and capacitance',
          keywords: ['coulomb', 'gauss law', 'ampere', 'biot-savart', 'maxwell', 'electric field', 'magnetic field'],
        },
      ],
    },
    {
      id: 'electronics_communication',
      name: 'Electronics & Communication Engineering',
      sectionAliases: [
        'electronics & communication engineering',
        'electronics and communication',
        'ec',
        'ec_core',
        'ec-core',
        'ece',
      ],
      topics: [
        {
          id: 'electronic_devices',
          name: 'Electronic Devices',
          description: 'Semiconductors, carrier transport, PN junction, Zener diode, BJT, MOS capacitor, MOSFET, LED',
          keywords: ['semiconductor', 'pn junction', 'zener', 'bjt', 'mosfet', 'carrier concentration', 'depletion layer'],
          patterns: [
            /\b(semiconductor|pn junction|zener diode|bjt|mosfet|depletion (?:layer|width)|carrier concentration|drift velocity)\b/i,
          ],
        },
        {
          id: 'analog_circuits',
          name: 'Analog Circuits',
          description: 'Diode circuits, BJT/MOSFET amplifiers, op-amp circuits, active filters, oscillators',
          keywords: ['op-amp', 'operational amplifier', 'amplifier', 'small signal', 'gain', 'filter', 'oscillator'],
          patterns: [
            /\b(op-amp|operational amplifier|small-signal|differential amplifier|bjt amplifier|mosfet amplifier|clipping circuit|clamping circuit)\b/i,
          ],
        },
        {
          id: 'digital_circuits',
          name: 'Digital Circuits',
          description: 'Combinational circuits, sequential circuits, counters, registers, ADCs, DACs, semiconductor memories',
          keywords: ['boolean', 'k-map', 'flip-flop', 'counter', 'multiplexer', 'adc', 'dac', 'finite state machine'],
          patterns: [
            /\b(combinational circuit|sequential circuit|flip-flop|counter|multiplexer|adc|dac|finite state machine|boolean)\b/i,
          ],
        },
        {
          id: 'communications',
          name: 'Communications',
          description: 'Random signals, noise, AM, FM, digital modulation (PCM, ASK, FSK, PSK, QAM), matched filter, BER',
          keywords: ['modulation', 'demodulation', 'pcm', 'psk', 'qam', 'ber', 'snr', 'matched filter', 'awgn'],
          patterns: [
            /\b(amplitude modulation|frequency modulation|pcm|qam|bpsk|qpsk|ber|bit error rate|matched filter|awgn|power spectral density)\b/i,
          ],
        },
        {
          id: 'electromagnetics',
          name: 'Electromagnetics',
          description: 'Maxwell equations, plane waves, Poynting vector, transmission lines, Smith chart, waveguides, antennas',
          keywords: ['maxwell', 'poynting', 'plane wave', 'transmission line', 'smith chart', 'waveguide', 'antenna'],
          patterns: [
            /\b(maxwell(?:'s)? equations?|poynting vector|plane wave|characteristic impedance|smith chart|waveguide|antenna radiation|skin depth)\b/i,
          ],
        },
        {
          id: 'networks_signals_systems',
          name: 'Networks, Signals & Systems',
          description: 'Network theorems, transient/AC analysis, two-port networks, LTI systems, Fourier, Laplace and z-transforms',
          keywords: ['thevenin', 'norton', 'two-port', 'lti system', 'fourier', 'laplace', 'z-transform', 'impulse response'],
        },
      ],
    },
    {
      id: 'civil_engineering',
      name: 'Civil Engineering',
      sectionAliases: ['civil engineering', 'civil', 'ce', 'ce_core', 'ce1_core', 'ce2_core', 'ce-core'],
      topics: [
        {
          id: 'structural_engineering',
          name: 'Structural Engineering',
          description: 'Solid mechanics, structural analysis (trusses, frames, moment distribution), concrete, steel structures',
          keywords: ['structural', 'concrete', 'rcc', 'prestressed', 'moment distribution', 'truss', 'shear force', 'steel'],
          patterns: [
            /\b(structural|concrete|rcc|prestressed|moment distribution|truss(?:es)?|shear force|bending moment|deflection of beam|steel structure)\b/i,
          ],
        },
        {
          id: 'geotechnical_engineering',
          name: 'Geotechnical Engineering',
          description: 'Soil mechanics, permeability, consolidation, shear strength, earth pressure, shallow & deep foundations',
          keywords: ['soil', 'geotechnical', 'permeability', 'consolidation', 'shear strength', 'bearing capacity', 'foundation'],
          patterns: [
            /\b(soil mechanics|geotechnical|permeability|consolidation|shear strength|bearing capacity|shallow foundation|deep foundation|mohr-coulomb)\b/i,
          ],
        },
        {
          id: 'water_resources',
          name: 'Water Resources & Fluid Mechanics',
          description: 'Fluid statics, laminar & turbulent flow, pipe flow, open channel flow, hydraulic jumps, hydrology',
          keywords: ['open channel', 'manning', 'hydraulic jump', 'hydrograph', 'weir', 'pipe network', 'runoff'],
          patterns: [
            /\b(open channel|manning(?:'s)? equation|hydraulic jump|hydrograph|weir|pipe network|runoff|darcy(?:'s)? law|aquifer)\b/i,
          ],
        },
        {
          id: 'environmental_engineering',
          name: 'Environmental Engineering',
          description: 'Water quality, water treatment, wastewater treatment, BOD, air pollution, municipal solid waste',
          keywords: ['bod', 'cod', 'wastewater', 'filtration', 'chlorination', 'air pollution', 'sedimentation'],
          patterns: [
            /\b(water treatment|wastewater|bod|cod|air pollution|activated sludge|coagulation|filtration|chlorination|solid waste)\b/i,
          ],
        },
        {
          id: 'transportation_engineering',
          name: 'Transportation Engineering',
          description: 'Geometric design of highways, pavement design, traffic engineering, sight distances',
          keywords: ['highway', 'pavement', 'traffic', 'sight distance', 'superelevation', 'cbr', 'signal design'],
          patterns: [
            /\b(highway|pavement|traffic flow|sight distance|superelevation|cbr|signal design|traffic volume)\b/i,
          ],
        },
        {
          id: 'geomatics_surveying',
          name: 'Geomatics & Surveying',
          description: 'Levelling, triangulation, total station, GPS, GIS, photogrammetry, contouring',
          keywords: ['surveying', 'levelling', 'theodolite', 'traverse', 'contour', 'gps', 'gis', 'photogrammetry'],
          patterns: [
            /\b(surveying|levelling|theodolite|traverse|contour|gps|gis|photogrammetry|total station)\b/i,
          ],
        },
      ],
    },
    {
      id: 'data_science_ai',
      name: 'Data Science & Artificial Intelligence',
      sectionAliases: ['data science', 'artificial intelligence', 'da', 'da_core', 'da-core', 'dsai'],
      topics: [
        {
          id: 'probability_statistics_inference',
          name: 'Probability & Statistical Inference',
          description: 'Random variables, distributions, conditional expectation, sampling, hypothesis testing, MLE',
          keywords: [
            'probability',
            'random variable',
            'expectation',
            'conditional expectation',
            'variance',
            'covariance',
            'correlation',
            'distribution',
            'bernoulli',
            'binomial',
            'poisson',
            'normal distribution',
            'exponential distribution',
            'uniform distribution',
            'chi-square',
            't-distribution',
            'cdf',
            'pdf',
            'pmf',
            'hypothesis testing',
            'p-value',
            't-test',
            'maximum likelihood',
            'mle',
            'central limit theorem',
            'confidence interval',
            'bayes',
          ],
          patterns: [
            /\b(conditional expectation|E\[(?:X\|Y|Y\|X|E\[X\|Y\])\]|E\[X\]|E\[Y\])\b/i,
            /\b(random variables?|continuous random variable|discrete random variable)\b/i,
            /\b(cumulative distribution function|probability density function|probability mass function|CDF|PDF|PMF)\b/i,
            /\b(standard normal random variable|normal distribution|exponentially distributed|bernoulli\b|poisson distribution|uniform distribution)\b/i,
            /\b(hypothesis testing|p-value|t-test|chi-square|maximum likelihood|mle\b|central limit theorem|confidence interval)\b/i,
            /\b(random experiment|balls? (?:are )?drawn from (?:the )?bag|coin-toss experiment|fair dice|fair die|fair coins?)\b/i,
          ],
          subtopics: [
            { id: 'probability_distributions', name: 'Probability Distributions', keywords: ['random variable', 'cdf', 'pdf', 'bernoulli', 'normal distribution', 'exponential'] },
            { id: 'conditional_expectation', name: 'Conditional Expectation & Moments', keywords: ['conditional expectation', 'expectation', 'variance', 'covariance'] },
            { id: 'statistical_inference', name: 'Sampling & Hypothesis Testing', keywords: ['hypothesis testing', 'p-value', 't-test', 'maximum likelihood', 'central limit theorem'] },
          ],
        },
        {
          id: 'linear_algebra_optimization',
          name: 'Linear Algebra & Optimization',
          description: 'Vector spaces, matrices, Gaussian elimination, eigenvalues, SVD, PCA, convex optimization',
          keywords: [
            'matrix',
            'matrices',
            'gaussian elimination',
            'upper triangular',
            'lower triangular',
            'determinant',
            'eigenvalue',
            'eigenvalues',
            'eigenvector',
            'eigenvectors',
            'rank',
            'invertible',
            'singular value',
            'svd',
            'pca',
            'principal component',
            'orthonormal',
            'orthogonal matrix',
            'basis vectors',
            'convex',
            'gradient descent',
            'loss function',
            'lagrange',
          ],
          patterns: [
            /\b(gaussian elimination|upper triangular|lower triangular|triangular matrix)\b/i,
            /\b(sum of (?:the )?elements in each row|row sum|characteristic polynomial|A\^\{\s*3\s*\}|Bx\s*=\s*0)\b/i,
            /\b(orthonormal basis|basis vectors?|linearly independent vectors? in \\mathbb\{R\}|\\mathbb\{R\\\(?\^\{?n\}?)\b/i,
            /\b(singular values?|svd\b|matrix A with real entries|Ax\s*=\s*0|invertible matrix|rank of A)\b/i,
            /\b(principal component|pca\b|variance of the projected data|covariance matrix)\b/i,
            /\b(convex (?:function|set|optimization)|gradient descent|lagrange multiplier)\b/i,
            /∥Ax∥|∥x∥|x\^\{?[⊤T]\}?x\s*=\s*1|I_\{?n\}?\s*\+\s*xx\^\{?[⊤T]\}?/i,
          ],
          subtopics: [
            { id: 'matrices_linear_systems', name: 'Matrices & Systems of Equations', keywords: ['matrix', 'gaussian elimination', 'upper triangular', 'rank', 'invertible'] },
            { id: 'eigenvalues_decompositions', name: 'Eigenvalues & Decompositions', keywords: ['eigenvalue', 'eigenvector', 'svd', 'singular value', 'orthonormal'] },
            { id: 'pca_optimization', name: 'PCA & Optimization', keywords: ['pca', 'principal component', 'gradient descent', 'convex', 'loss function'] },
          ],
        },
        {
          id: 'programming_data_structures',
          name: 'Programming & Data Structures',
          description: 'Python programming, data structures (stacks, queues, linked lists, trees, hash tables), searching, sorting, graph algorithms',
          keywords: [
            'python',
            'stack',
            'queue',
            'linked list',
            'tree',
            'hash table',
            'hash function',
            'linear probing',
            'binary search',
            'sorting',
            'insertion sort',
            'merge sort',
            'quick sort',
            'bubble sort',
            'algorithm',
            'complexity',
            'worst case',
            'graph',
            'directed graph',
            'topological sort',
            'pseudocode',
          ],
          patterns: [
            /\b(hash table|hash function|linear probing|quadratic probing|double hashing|collision resolution)\b/i,
            /\b(python (?:declaration|code|snippet|statement)|def\s+[a-z_][a-z0-9_]*\s*\(|(?:extend|append)\s*\([A-Za-z0-9_]+\)|while\s+.*in\s+[A-Za-z0-9_]+:)\b/i,
            /\b(binary search|linear search|worst case(?: time)?|O\(\s*log\s*n\s*\))\b/i,
            /\b(insertion sort|selection sort|merge sort|quick sort|bubble sort|swaps to sort|sorting algorithm)\b/i,
            /\b(empty stack|push\s+.*onto\s+S|pop\s+.*from\s+S|queue|linked list|pseudocode)\b/i,
            /\b(directed graph|simple, unweighted, and undirected graph|topological (?:sort|ordering)|vertices and edges of G)\b/i,
          ],
          subtopics: [
            { id: 'python_programming', name: 'Python Programming', keywords: ['python', 'def ', 'python list', 'append', 'extend', 'recursion'] },
            { id: 'data_structures', name: 'Data Structures', keywords: ['stack', 'queue', 'linked list', 'hash table', 'hash function', 'linear probing'] },
            { id: 'algorithms_complexity', name: 'Algorithms & Complexity', keywords: ['binary search', 'insertion sort', 'merge sort', 'sorting', 'graph algorithm', 'depth-first search', 'dfs', 'bfs', 'shortest path', 'directed graph', 'adjacency list'] },
          ],
        },
        {
          id: 'database_management',
          name: 'Database Management & Warehousing',
          description: 'SQL, normalization, relational algebra, foreign keys, functional dependencies, OLAP, data warehouse',
          keywords: [
            'sql',
            'database',
            'relational',
            'relation',
            'table',
            'normalization',
            'functional dependency',
            'candidate key',
            'primary key',
            'foreign key',
            'schema',
            'relational algebra',
            'tuple calculus',
            'data warehouse',
            'olap',
            'fact table',
            'dimension',
            'bcnf',
            '3nf',
          ],
          patterns: [
            /\b(dependency-preserving|relational decomposition|functional dependenc(?:y|ies)|lossless(?:-join)? decomposition)\b/i,
            /\b(relational schema|relational operators?|tuple relational calculus|relational algebra)\b/i,
            /\b(PRIMARY KEY|FOREIGN KEY|REFERENCES\s+[a-z_]|candidate keys? of [A-Z]|candidate key in the [a-z_]+ relation)\b/i,
            /\b(SELECT\s+.*FROM|GROUP BY|HAVING|ORDER BY|relation named|SQL query|NATURAL JOIN|INNER JOIN|tables?,\s*[A-Z][a-z]+ and [A-Z][a-z]+,\s*of a bank)\b/i,
            /\b(data warehouse|olap application|fact table|dimension attributes?|star schema|snowflake schema)\b/i,
            /\b(?:attributes?\s+[A-Z]{3,}|[A-Z]{1,4}\s*→\s*[A-Z]{2,}|[A-Z]{2,}\s*→\s*[A-Z]{1,4})\b/,
          ],
          subtopics: [
            { id: 'relational_algebra_sql', name: 'Relational Algebra & SQL', keywords: ['relational algebra', 'sql', 'select', 'join', 'sql query', 'group by'] },
            { id: 'normalization_integrity', name: 'Integrity & Normalization', keywords: ['functional dependency', 'functional dependencies', 'candidate key', 'primary key', 'foreign key', 'normalization', 'bcnf', 'boyce-codd', '3nf', 'dependency-preserving'] },
            { id: 'data_warehousing_olap', name: 'Data Warehousing & OLAP', keywords: ['data warehouse', 'olap', 'fact table', 'dimension table'] },
          ],
        },
        {
          id: 'machine_learning',
          name: 'Machine Learning',
          description: 'Supervised learning (regression, classification, SVM, decision trees), neural networks, unsupervised learning (clustering)',
          keywords: [
            'machine learning',
            'regression',
            'linear regression',
            'least-squares',
            'classifier',
            'classification',
            'linear classifier',
            'binary classifier',
            'svm',
            'support vector',
            'decision tree',
            'random forest',
            'clustering',
            'k-means',
            'hierarchical clustering',
            'single linkage',
            'complete linkage',
            'neural network',
            'relu',
            'activation function',
            'perceptron',
            'naive bayes',
            'cross-validation',
          ],
          patterns: [
            /\b(linear least-squares regression|linear regression|ridge regression|fit a model\s+y\s*=)\b/i,
            /\b(linear classifier|linear binary classifier|binary classifier|w\^\{?[⊤T]\}?x\s*\+\s*b|perceptron criterion|decision boundary)\b/i,
            /\b(support vectors?|support vector machine|svm\b|margin of (?:the )?classifier)\b/i,
            /\b(decision trees?|random forests?|information gain|gini index|gini impurity)\b/i,
            /\b(single linkage|complete linkage|average linkage|hierarchical clustering|k-means|k-medoids|clustering algorithm|dendrogram|dissimilarity between two objects)\b/i,
            /\b(neural network|relu function|activation function|feed-forward|perceptron|backpropagation|rectified linear unit)\b/i,
            /\b(naive bayes classifier|two-class problem|class labels?|nearest (?:neighbor|mean|centroid))\b/i,
          ],
          subtopics: [
            { id: 'linear_regression', name: 'Linear Regression', keywords: ['linear regression', 'least-squares', 'ridge regression', 'mean squared error'] },
            { id: 'logistic_regression', name: 'Logistic Regression', keywords: ['logistic regression', 'cross-entropy', 'sigmoid', 'log-odds'] },
            { id: 'decision_trees', name: 'Decision Trees', keywords: ['decision tree', 'random forest', 'information gain', 'entropy', 'gini impurity'] },
            { id: 'svm', name: 'Support Vector Machines', keywords: ['support vector', 'svm', 'margin', 'hyperplane', 'kernel trick'] },
            { id: 'clustering', name: 'Clustering', keywords: ['clustering', 'k-means', 'hierarchical clustering', 'single linkage', 'complete linkage'] },
            { id: 'neural_networks', name: 'Neural Networks & Deep Learning', keywords: ['neural network', 'relu', 'activation function', 'perceptron', 'feed-forward'] },
          ],
        },
        {
          id: 'artificial_intelligence',
          name: 'Artificial Intelligence',
          description: 'Search algorithms (A*, heuristic, minimax, alpha-beta pruning), propositional logic, Bayesian networks',
          keywords: [
            'artificial intelligence',
            'search algorithm',
            'a* search',
            'a* algorithm',
            'heuristic',
            'state graph',
            'game tree',
            'max agent',
            'min agent',
            'minimax',
            'alpha-beta',
            'bayesian network',
            'conditional independence',
            'variable elimination',
            'gibbs sampling',
            'knowledge representation',
          ],
          patterns: [
            /\b(A\^?\{\s*[∗*]\s*\}|A[∗*]\s*algorithm|heuristic function|admissible heuristic|state graph)\b/i,
            /\b(action cost along the edges|frontier|informed search|best-first search)\b/i,
            /\b(game trees?|max agent|min agent|minimax|alpha-beta pruning|adversarial search)\b/i,
            /\b(bayesian networks?|variable elimination|gibbs sampling|conditional independence|markov blanket)\b/i,
            /\b(propositional statements?|propositional logic|first-order logic|predicate logic)\b/i,
          ],
          subtopics: [
            { id: 'search_algorithms', name: 'Search & Heuristics', keywords: ['a* search', 'a* algorithm', 'heuristic', 'state graph', 'game tree', 'minimax', 'alpha-beta', 'frontier'] },
            { id: 'logic_reasoning', name: 'Logic & Representation', keywords: ['propositional', 'propositional logic', 'predicate logic', 'knowledge representation'] },
            { id: 'bayesian_networks', name: 'Probabilistic Reasoning', keywords: ['bayesian network', 'conditional independence', 'variable elimination', 'gibbs sampling'] },
          ],
        },
      ],
    },
    ...GATE_23_DISCIPLINE_SUBJECTS,
    {
      id: 'machine_learning',
      name: 'Machine Learning',
      sectionAliases: ['machine learning', 'ml', 'machine_learning'],
      topics: [
        {
          id: 'linear_regression',
          name: 'Linear Regression',
          description: 'Simple and multiple linear regression, least-squares, ridge regression, MSE',
          keywords: ['linear regression', 'least-squares', 'ridge regression', 'mean squared error', 'normal equations', 'y = wx'],
          patterns: [/\b(linear least-squares regression|linear regression|ridge regression|fit a model\s+y\s*=)\b/i],
        },
        {
          id: 'logistic_regression',
          name: 'Logistic Regression',
          description: 'Binary and multiclass logistic regression, cross-entropy, log-odds, sigmoid',
          keywords: ['logistic regression', 'cross-entropy', 'sigmoid', 'odds ratio', 'log-odds', 'binary logistic'],
          patterns: [/\b(logistic regression|cross-entropy|sigmoid function|log-odds)\b/i],
        },
        {
          id: 'decision_trees',
          name: 'Decision Trees',
          description: 'Decision trees, information gain, entropy, Gini impurity, random forests',
          keywords: ['decision tree', 'random forest', 'information gain', 'entropy', 'gini impurity', 'pruning', 'leaf node'],
          patterns: [/\b(decision trees?|random forests?|information gain|gini index|gini impurity)\b/i],
        },
        {
          id: 'svm',
          name: 'Support Vector Machines',
          description: 'Maximal margin classifiers, soft margin, support vectors, kernel trick, dual formulation',
          keywords: ['support vector', 'svm', 'margin', 'hyperplane', 'kernel trick', 'slack variable', 'linear classifier'],
          patterns: [/\b(support vectors?|support vector machine|linear binary classifier|margin of (?:the )?classifier|w\^\{?[⊤T]\}?x\s*\+\s*b)\b/i],
        },
        {
          id: 'clustering',
          name: 'Clustering',
          description: 'K-means, hierarchical clustering, single/complete/average linkage, dendrograms',
          keywords: ['clustering', 'k-means', 'hierarchical clustering', 'single linkage', 'complete linkage', 'average linkage', 'dissimilarity', 'dendrogram', 'centroid'],
          patterns: [/\b(single linkage|complete linkage|average linkage|hierarchical clustering|k-means|k-medoids|clustering algorithm|dendrogram|dissimilarity between two objects)\b/i],
        },
        {
          id: 'neural_networks',
          name: 'Neural Networks & Deep Learning',
          description: 'Multilayer perceptrons, activation functions (ReLU, sigmoid), feed-forward networks, backpropagation',
          keywords: ['neural network', 'relu', 'activation function', 'rectified linear unit', 'feed-forward', 'perceptron', 'backpropagation'],
          patterns: [/\b(neural network|relu function|activation function|feed-forward|perceptron|backpropagation|rectified linear unit)\b/i],
        },
      ],
    },
    {
      id: 'technical_core',
      name: 'Technical Core',
      sectionAliases: ['core', 'technical', 'engineering'],
      topics: [
        {
          id: 'core_fundamentals',
          name: 'Core Fundamentals',
          description: 'Discipline-specific fundamental concepts, equations, and principles',
          keywords: ['algorithm', 'circuit', 'signal', 'structure', 'thermodynamics', 'fluid', 'reaction', 'material'],
        },
        {
          id: 'systems_analysis',
          name: 'Systems & Analysis',
          description: 'Architectures, protocols, dynamic processes, simulations, and measurements',
          keywords: ['system', 'pipeline', 'process', 'memory', 'network', 'control', 'measurement', 'instrumentation'],
        },
        {
          id: 'advanced_applications',
          name: 'Advanced Applications',
          description: 'Optimization, synthesis, design problems, dynamic models, and numerical solutions',
          keywords: ['optimization', 'design', 'synthesis', 'complexity', 'analysis', 'modeling', 'simulation'],
        },
      ],
    },
  ],
};

import examTaxonomiesJson from '../../data/topics/exam-taxonomies.json';

// ── Built-in GATE DA 196-Topic Taxonomy ─────────────────────────────────────

export const GATE_DA_TAXONOMY: ExamTaxonomy = {
  examId: 'gate-da',
  examName: 'GATE Data Science and Artificial Intelligence (DA)',
  subjects: (examTaxonomiesJson.taxonomies['gate-da'] as unknown as ExamTaxonomy).subjects || [],
};

// Helper to construct discipline-specific GATE taxonomies across all 30 disciplines
function buildGateDisciplineTaxonomies(): Record<string, ExamTaxonomy> {
  const result: Record<string, ExamTaxonomy> = {};
  const gaSubj = GATE_TAXONOMY.subjects.find((s) => s.id === 'general_aptitude');
  const mathSubj = GATE_TAXONOMY.subjects.find((s) => s.id === 'engineering_mathematics');

  for (const [code, meta] of Object.entries(GATE_DISCIPLINE_METADATA)) {
    if (code === 'da') {
      result['gate-da'] = GATE_DA_TAXONOMY;
      continue;
    }
    const coreSubj = GATE_TAXONOMY.subjects.find((s) => s.id === meta.subjectId);
    const subjs: SubjectTaxonomy[] = [];
    if (gaSubj) subjs.push(gaSubj);
    if (mathSubj) subjs.push(mathSubj);
    if (coreSubj) subjs.push(coreSubj);

    result[`gate-${code}`] = {
      examId: `gate-${code}`,
      examName: `GATE ${meta.name} (${code.toUpperCase()})`,
      subjects: subjs,
    };
  }
  return result;
}

export const SSC_CHSL_TIER1_TAXONOMY: ExamTaxonomy = {
  examId: 'ssc-chsl-tier1',
  examName: 'SSC CHSL (Tier 1)',
  subjects: SSC_CHSL_TAXONOMY.subjects.filter((s) =>
    ['english_language', 'general_intelligence_reasoning', 'quantitative_aptitude', 'general_awareness'].includes(s.id)
  ),
};

export const SSC_CHSL_TIER2_TAXONOMY: ExamTaxonomy = {
  examId: 'ssc-chsl-tier2',
  examName: 'SSC CHSL (Tier 2)',
  subjects: SSC_CHSL_TAXONOMY.subjects.filter((s) =>
    ['quantitative_aptitude', 'general_intelligence_reasoning', 'english_language', 'general_awareness', 'computer_knowledge', 'descriptive_writing'].includes(s.id)
  ),
};

interface SscTopicPatternAddition {
  keywords?: string[];
  patterns: RegExp[];
}

function extendSscSubjects(
  baseSubjects: SubjectTaxonomy[],
  additionsBySubjectAndTopic: Record<string, Record<string, SscTopicPatternAddition>>
): SubjectTaxonomy[] {
  return baseSubjects.map((subject) => {
    const topicExtensions = additionsBySubjectAndTopic[subject.id];
    if (!topicExtensions) return subject;
    return {
      ...subject,
      topics: subject.topics.map((topic) => {
        const ext = topicExtensions[topic.id];
        if (!ext) return topic;
        return {
          ...topic,
          keywords: ext.keywords ? Array.from(new Set([...(topic.keywords || []), ...ext.keywords])) : topic.keywords,
          patterns: [...(topic.patterns || []), ...ext.patterns],
        };
      }),
    };
  });
}

const SSC_CGL_TOPIC_EXTENSIONS: Record<string, Record<string, SscTopicPatternAddition>> = {
  english_language: {
    vocabulary: {
      patterns: [
        /\b(can\s+be\s+substituted\s+for\s+the\s+given\s+(?:words\/sentence|words|sentence))\b/i,
        /\b(not\s+merely\s+for\s+its\s+age\s+but\s+also\s+for)\b/i,
      ],
    },
    grammar: {
      patterns: [
        /\b(identify\s+the\s+error\s+in\s+the\s+sentence|choose\s+the\s+correct\s+phrasal\s+verb|no\s+sooner\s+had\b.*\bthan\b|not\s+until\b.*\bbecome\s+evident|by\s+the\s+time\s+the)\b/i,
        // Match complete sentence-level "Select the correct option" items whose single/double underscore was stripped during text normalization
        /\bselect\s+the\s+correct\s+option\b(?![\s\S]*\b(?:spelt|spelling|synonym|antonym|idiom|opposite|nearest|substitute|meaning\s+of)\b)(?:[^a-z\n]*[a-z]+){5,}/i,
      ],
    },
  },
  general_intelligence_reasoning: {
    classification: {
      patterns: [
        /\b(which\s+word\s+does\s+not\s+belong\s+to\s+the\s+category|which\s+number\s+set\s+is\s+different|choose\s+the\s+odd\s+one|identify\s+the\s+odd\s+(?:number|crop|city)|which\s+three-letter\s+combination\s+is\s+different|identify\s+the\s+(?:word|number)\s+(?:that|which)\s+is\s+different|identify\s+the\s+different\s+\w+|select\s+the\s+(?:one\s+that\s+is\s+different|different\s+\w+|odd\s+one)|choose\s+the\s+different\s+one|which\s+city\s+is\s+different|does\s+not\s+fit\s+(?:in\s+the\s+group|this\s+rule)|doesn't\s+fit\s+this\s+rule|breaks\s+the\s+rule|does\s+not\s+follow\s+the\s+(?:double-step|ascending)|does\s+not\s+belong\b|not\s+an\s+anagram)\b/i,
        /\b(choose\s+the\s+option\s+that\s+is\s+similar\s+to\s+the\s+following\s+numbers|similar\s+to\s+the\s+given)\b/i,
      ],
    },
    series: {
      patterns: [
        /\b(what\s+comes\s+next\s*:|complete\s+the\s+pattern\s*:|find\s+the\s+(?:missing|next)\s+term|in\s+the\s+sequence\b|letter\s+sequence|which\s+letter\s+(?:is\s+the\s+\d+(?:st|nd|rd|th)|comes\s+\d+(?:st|nd|rd|th))|what\s+is\s+the\s+\d+(?:st|nd|rd|th)\s+term\s+of|fill\s+in\s+the\s+missing\s+letter\s+based\s+on\s+an\s+alphabetical\s+pattern|identify\s+the\s+pattern)\b/i,
      ],
    },
    analogy: {
      patterns: [
        /["']?\b[A-Z]{4,}\b["']?\s*(?:is\s+to|::)\s*["']?\b[A-Z]{4,}\b["']?\s+as\s+["']?\b[A-Z]{4,}\b["']?/i,
      ],
    },
    coding_decoding: {
      patterns: [
        /\b(how\s+many\s+letters\s+in\s+["']?[A-Z]+["']?\s+are\s+between|equidistant\s+from\s+both\s+ends|alphabetical\s+symmetry|total\s+number\s+of\s+words\s+that\s+begin\s+with|vowel\s+from\s+the\s+right|lies\s+exactly\s+between\s+[A-Z]\s+and\s+[A-Z]|alphabetical\s+index|reverse\s+code|assign\s+even\s+numbers\s+to\s+vowels|prefixes\s+can\s+complete|first\s+in\s+the\s+dictionary|arranged\s+in\s+alphabetical\s+order|letters\s+with\s+a\s+position\s+sum\b)\b/i,
        /\b(cannot\s+be\s+constructed\s+using\s+the\s+letters|word\s+(?:which\s+|that\s+)?(?:can|cannot)\s+be\s+formed\s+(?:from|using)\s+the\s+letters|formed\s+by\s+changing\s+exactly\s+one\s+letter|uses\s+an\s+extra\s+letter\s+not\s+found|form\s+an\s+appropriate\s*\(?meaningful\)?\s*word|meaningful\s+word\s+(?:can\s+be\s+formed|when\s+the\s+numbers\s+are\s+translated|form\s+a\s+meaningful\s+word)|two\s+matrices\s+are\s+provided|matrix-i.*matrix-ii|roll\s+numbers\s+are\s+likely\s+to\s+be\s+from|number\s+codes\s+for\s+the\s+given\s+letters)\b/i,
        /["']?\b[A-Z]{3,}\b["']?\s+(?:is\s+written\s+as|=)\s+["']?\b[A-Z]{3,}\b["']?|\b(?:if\s+[A-Z]+\s+becomes\s+[A-Z]+,\s+how\s+is\s+[A-Z]+\s+written|in\s+a\s+code\s+A=\d+|if\s+[A-Z]\s*=\s*\d+,\s*[A-Z]\s*=\s*\d+)\b/i,
      ],
    },
    spatial_visual: {
      patterns: [
        /\b(which\s+figure\s+best\s+represents\s+the\s+relation\s+among)\b/i,
      ],
    },
    logical_reasoning: {
      patterns: [
        /\b(identical\s+to\s+(?:each\s+other|the\s+address\s+given)|same\s+examination\s+centre|six-storey\s+building|8-storey\s+building|eligibility\s+criteria|receives\s+higher\s+grades\s+than|digital\s+root|palindromes|only\s+prime\s+digits|perfect\s+cube|sub-committee\s+of\s+\d+\s+members)\b/i,
        /\bstatement[\s\S]*?(?:inferences|conclusions|judgements)|judgements\s+that\s+must\s+hold\b/i,
        /\b(days\s+(?:after|before)\b|hosted\s+it\s+\w+\s+days\s+later|7th\s+day\s+of\s+a\s+month|seminars?\s+were\s+held\s+in|centre\s+codes\s+and\s+roll\s+numbers)\b/i,
        /\b(what\s+should\s+(?:you|the\s+doctor)\s+(?:do|prioritize)|what\s+do\s+you\s+do|what\s+will\s+you\s+do|what\s+is\s+your\s+first\s+step|guide\s+your\s+decision|legal\s+principle\s+is\s+violated)\b/i,
        /\bif\s+['"]?[A-Z]['"]?\s+means\b|\b(means\s+['"]?(?:addition|subtraction|multiplication|division)|interchange\s+(?:two\s+)?signs|two\s+signs\s+to\s+(?:interchange|swap)|signs\s+(?:need\s+)?to\s+(?:be\s+)?(?:interchanged?|swap)|code\s+symbols|sequence\s+of\s+mathematical\s+signs|interchange\s+i\.?e\.?|evaluate:\s*\d+\s*[-+×÷])/i,
        /\b(then\s+which\s+is\s+valid|where\s+a\s*\$\s*b|if\s+\d+\s*[→#\+\*×−-]\s*\d+\s*=\s*\d+|if\s+\d+\s*→\s*\d+|let\s+a\s*%\s*b|what\s+is\s+\d+\s*&\s*\d+)\b|\bif\s+\d+\s*=\s*\d+[\s\S]*\bthen\s+\d+\s*=/i,
        // CGL-only Arithmetical Reasoning word problems inside Reasoning (isolated from SSC CHSL screenshot-audit test)
        /\b(milk-water\s+ratio|salt\s+and\s+water|ratio\s+of\s+acid\s+to\s+water|sum\s+of\s+three\s+consecutive\s+even|smallest\s+number\s+(?:which,?\s+)?when\s+divided\s+by|multiple\s+of\s+3|remainder\s+when\s+\d+|divisible\s+by\s+both|first\s+five\s+natural\s+numbers|sum\s+of\s+first\s+\d+\s+odd|product\s+of\s+all\s+(?:the\s+)?digits|sum\s+of\s+all\s+digits|sum\s+of\s+(?:the\s+)?last\s+five\s+digits|subtracted\s+from\s+the\s+4th\s+digit|average\s+of\s+5\s+consecutive|sum\s+of\s+\d+\s+and\s+\d+|sum\s+of\s+two\s+numbers\s+is\s+\d+|average\s+speed\s+of\s+the\s+person|product\s+of\s+two\s+numbers.*\bhcf\b|\bhcf\b.*\blcm\b|population\s+of\s+a\s+village\s+increased)\b/i,
        /\b(taps\s+can\s+fill|inlet\s+pipe|train\s+\d+\s+meters\s+long|train\s+takes\s+\d+\s+minutes|train\s+travels\s+a\s+distance|rows\s+\d+\s+km\s+downstream|5\s+machines\s+5\s+minutes|5\s+cats\s+can\s+catch|handshakes|partners\s+in\s+a\s+business|compound\s+interest|profit\s+percent|net\s+change\s+in\s+the\s+number|net\s+percentage\s+change|saves\s+₹?\d+|discount\s+is\s+applied|cost\s+price\s+of\s+\d+\s+articles|sells\s+erasers|buys\s+\d+\s+pens|how\s+many\s+pens\s+can\s+you\s+buy|wants\s+to\s+make\s+a\s+profit|buys\s+1\s+banana|girls\s+failed|share\s+of\s+the\s+total\s+profit|contribute\s+Rs\b|shared\s+among\s+\d+\s+people|25%\s+of\s+\d+|A:B\s*=\s*\d+:\d+|diagonals\s+does\s+a\s+hexagon|volume\s+of\s+the\s+cone|length\s+of\s+its\s+diagonal|if\s+11\s*\/\s*19\s*=\s*A|if\s+[A-Z]\s*\+\s*[A-Z]\s*=\s*2[A-Z]|144.*27)\b/i,
      ],
    },
  },
  quantitative_aptitude: {
    arithmetic: {
      patterns: [
        /\b(literate\s+males|eligible\s+voters|base\s+cost|markup|trade\s+discount|printed\s+price|market\s+price|discounted\s+price|festive\s+deal|combo\s+offer|effective\s+price|gst\s+on\s+the\s+discounted|cost\s+price\s+of|gains\s+\d+|net\s+gain\s+or\s+loss|reduction\s+of\s+\d+[\s\S]*\bprice\s+of\s+sugar\b|five\s+times\s+its\s+initial\s+value|compounding\s+interest|depreciates\s+\d+|population\s+of\s+a\s+village|rose\s+to\s+\d+\s+from\s+\d+|rate\s+of\s+growth\s+per\s+annum)\b/i,
        /\b(pure\s+spirit|pure\s+milk|removed\s+and\s+replaced|salt\s+concentration|share\s+a\s+rented\s+field|share\s+profit\s+in|stakeholders|partners\s+[A-Z]\s+and\s+[A-Z]|starts\s+a\s+business|partners\s+invest|build\s+up\s+a\s+wall|do\s+a\s+certain\s+work|boys\s+can\s+build\s+a\s+house|complete\s+the\s+same\s+work|copy\s+\d+\s+pages|filling\s+a\s+tank|taps\s+can\s+fill|pipe\s+can\s+empty|milk\s+bottles\s+in\s+\d+\s+minutes|fills\s+[\d.]+\s+liters|work\s+together,\s+how\s+many\s+days|earn\s+₹?\d+\s+for\s+a\s+job|twice\s+as\s+efficient)\b/i,
        /\b(mileage\s+in\s+km|liters\s+of\s+(?:petrol|fuel)|time\s+taken\s+to\s+cover|travelled\s+.*walked\s+back|travel\s+the\s+same\s+distance\s+at\s+speeds|average\s+salary|cricketer'?s\s+average|average\s+spending|combined\s+average|average\s+return|overall\s+percentage|recipe\s+requires|percent\s+is\s+the\s+final\s+result|difference\s+between\s+\d+%\s+of\s+a\s+number|attempted\s+\d+%\s+of\s+the\s+questions|blue\s+balls,\s+what\s+is\s+the\s+total|saves\s+Rs|salary\s+on\s+rent|marks\s+in\s+mathematics\s+were|unknown\s+percentage\s+to\s+return)\b|\bof\s+\$?A\b[\s\S]*\bof\s+\$?B\b[\s\S]*\bof\s+\$?C\b/i,
      ],
    },
    number_system: {
      patterns: [
        /\b(perfect\s+square|square\s+root\s+of|terminating\s+decimal|rational\s+and\s+a\s+terminating|whole\s+number|whole\s+numbers|real\s+but\s+not\s+rational|neither\s+rational\s+nor\s+integer|natural\s+numbers|exact(?:ly)?\s+\d+\s+divisors|rationalize|cubic\s+meter\s+tank|milliliters\s+of\s+water|liters\s+of\s+water|hourly\s+wage\s+as\s+a\s+fraction|subtract\s+the\s+square\s+of\s+a\s+number)\b/i,
        /(\\sqrt\{|4\s*\+\s*44\s*\+\s*444|\(0\.4\s*\\times\s*0\.4|3\.45\s*\+\s*6\.78|0\.1667\s*\\times\s*0\.8333|\(34\.12\)\^2|\?.*\\sqrt\{81\})/,
      ],
    },
    algebra: {
      patterns: [
        /\b(have\s+no\s+solution|equation\s+of\s+line\s+through|quation\s+of\s+line\s+through|passes\s+through\s+which\s+point|lies\s+on\s+y\b|crosses\s+x-axis|[xy]-intercept|perpendicular|solution\s+to\s+the\s+system|line\s+passing\s+through)\b/i,
        /(\(a\s*\+\s*1\)\^2|\(x\s*\+\s*1\)\^2|x\^\{?3\}?\s*\+\s*\\frac\{8\}|a\^\{?3\}?\s*\+\s*b\^\{?3\}?|\\sqrt\{5\+x\}|\\sqrt\{7\+x\}|\\sqrt\{a\}\s*\+\s*\\sqrt\{b\}|subtract\s+twice\s+the\s+number,\s+the\s+result\s+is\s+80|y\s*=\s*mx\s*\+\s*1|\(x\+y\):\(x-y\)|x\s*=\s*\\sqrt\{2\}\s*\+\s*1)/,
      ],
    },
    geometry: {
      patterns: [
        /\b(exterior\s+angles\s+of\s+any\s+polygon|interior\s+angles\s+of\s+a|parallelogram\s+is\s+a\s+quadrilateral|alternate\s+interior\s+angles|corresponding\s+angles|vertically\s+opposite|chords\s+in\s+a\s+circle|chords?\s+AB\s+and\s+(?:chord\s+)?CD|subtended\s+by\s+arc|subtend\s+angles\s+of|reflex\s+angle|congruent|rule\s+proves|\blmn\b.*\bopq\b|circumcenter|segment\s+joining\s+\(\d+|minimum\s+distance\s+from\s+the\s+origin|vertices\s+at\s+A\(\d+|vertices\s+of\s+a\s+triangle\s+with\s+coordinates|diagonals\s+from\s+one\s+vertex\s+of\s+an\s+octagon|angles\s+are\s+complementary)\b/i,
      ],
    },
    mensuration: {
      patterns: [
        /\b(regular\s+hexagon|hexagonal\s+(?:nut|mirror)|rectangular\s+parallelepiped|right\s+trapezoidal\s+field|adjoining\s+trapezoids|triangular\s+(?:plots?|traffic\s+sign|window|field)|l-shaped\s+floor|wooden\s+box|rectangular\s+(?:plot|room|aquarium)|bathroom\s+floor|kitchen\s+wall|floor\s+is\s+\d+\s*m\s+by\s+\d+\s*m|square\s+tile|square\s+field\s+has\s+a\s+diagonal|square\s+plot\s+of\s+area|area\s+equal\s+to\s+the\s+sheet|area\s+of\s+a\s+regular\s+triangle|composite\s+wall|pyramidal\s+turrets|water\s+level|footpath\s+\d+\s*m\s+wide|inradius\s+of\s+\d+\s*cm|diagonal\s+of\s+a\s+rectangle|store\s+sign\s+is\s+a\s+\d+m|square\s+and\s+a\s+rectangle\s+have\s+equal\s+areas|rectangular\s+field\s+has\s+an\s+area)\b/i,
      ],
    },
    trigonometry: {
      patterns: [
        /\b(radian\s+measure\s+of|radians\s+to\s+degrees|to\s+radians|shadow\s+cast\s+by\s+the\s+tower|wheelchair\s+ramp.*angle\s+of|ladder\s+reaches\s+a\s+window.*angle|casts\s+a\s+4-foot\s+shadow)\b/i,
      ],
    },
    data_interpretation: {
      keywords: ['standard deviation', 'median', 'mode', 'class interval', 'frequency'],
      patterns: [
        /\b(table\s+[–-]\s+daily\s+wages|average\s+daily\s+fuel\s+usage|standard\s+deviation|mean\s+age\s+of\s+the\s+given|median\s+of\s+the\s+following\s+data|mode\s+of\s+the\s+(?:marks|data\s+set)|class\s+interval)\b/i,
      ],
    },
  },
};

export const SSC_CGL_TAXONOMY: ExamTaxonomy = {
  examId: 'ssc-cgl',
  examName: 'SSC CGL',
  subjects: extendSscSubjects(SSC_CHSL_TAXONOMY.subjects, SSC_CGL_TOPIC_EXTENSIONS),
};

export const SSC_CGL_TIER1_TAXONOMY: ExamTaxonomy = {
  examId: 'ssc-cgl-tier1',
  examName: 'SSC CGL (Tier 1)',
  subjects: SSC_CGL_TAXONOMY.subjects.filter((s) =>
    ['english_language', 'general_intelligence_reasoning', 'quantitative_aptitude', 'general_awareness'].includes(s.id)
  ),
};

export const SSC_CGL_TIER2_TAXONOMY: ExamTaxonomy = {
  examId: 'ssc-cgl-tier2',
  examName: 'SSC CGL (Tier 2)',
  subjects: SSC_CGL_TAXONOMY.subjects.filter((s) =>
    ['quantitative_aptitude', 'general_intelligence_reasoning', 'english_language', 'general_awareness', 'computer_knowledge', 'descriptive_writing'].includes(s.id)
  ),
};

// ── ECET & EAPCET (AP / TG) Subject & Branch Taxonomies ─────────────────────

function withAdditionalAliases(subject: SubjectTaxonomy | undefined, extraAliases: string[]): SubjectTaxonomy | undefined {
  if (!subject) return undefined;
  const merged = Array.from(new Set([...(subject.sectionAliases || []), ...extraAliases]));
  return {
    ...subject,
    sectionAliases: merged,
  };
}

function buildMpcMathematicsSubject(): SubjectTaxonomy {
  const gateMathTopics = GATE_TAXONOMY.subjects.find((s) => s.id === 'engineering_mathematics')?.topics || [];
  return {
    id: 'mathematics',
    name: 'Mathematics',
    sectionAliases: [
      'mathematics',
      'maths',
      'math',
      'mpc mathematics',
      'engineering mathematics',
      'part i mathematics',
      'section i mathematics',
    ],
    topics: [
      ...gateMathTopics,
      {
        id: 'algebra_complex_quadratics',
        name: 'Algebra, Complex Numbers & Matrices',
        description: 'Complex numbers, De Moivre theorem, quadratic equations, permutations, binomial theorem, partial fractions',
        keywords: [
          'complex number',
          'argand',
          'de moivre',
          'quadratic equation',
          'discriminant',
          'roots of equation',
          'binomial theorem',
          'partial fraction',
          'permutation',
          'combination',
          'logarithm',
          'progression',
          'harmonic progression',
        ],
        patterns: [
          /\b(de\s*moivre|argand\s*plane|modulus\s*and\s*amplitude|conjugate\s*of\s*a\s*complex)\b/i,
          /\b(roots\s*of\s*(?:the\s*)?(?:quadratic\s*)?equation|binomial\s*coefficient|partial\s*fractions?)\b/i,
        ],
      },
      {
        id: 'trigonometry',
        name: 'Trigonometry & Inverse Trigonometry',
        description: 'Compound & multiple angles, trigonometric equations, inverse trigonometric functions, properties of triangles',
        keywords: [
          'trigonometry',
          'trigonometric',
          'sin',
          'cos',
          'tan',
          'sec',
          'cosec',
          'cot',
          'arcsin',
          'arccos',
          'arctan',
          'compound angle',
          'heights and distances',
          'angle of elevation',
          'circumradius',
          'inradius',
        ],
        patterns: [
          /\b(sin\^?-?1|cos\^?-?1|tan\^?-?1|sin\s*\d+°|cos\s*\d+°|general\s*solution\s*of\s*sin|properties\s*of\s*triangles)\b/i,
        ],
      },
      {
        id: 'coordinate_geometry_vectors',
        name: 'Coordinate Geometry (2D/3D) & Vectors',
        description: 'Straight lines, circles, conic sections (parabola, ellipse, hyperbola), 3D direction cosines, planes, vector products',
        keywords: [
          'straight line',
          'slope',
          'intercept',
          'conic section',
          'parabola',
          'ellipse',
          'hyperbola',
          'eccentricity',
          'focus',
          'directrix',
          'latus rectum',
          'direction cosines',
          'direction ratios',
          'coplanar vectors',
          'scalar triple product',
          'vector product',
          'tangent to the circle',
          'locus',
        ],
        patterns: [
          /\b(eccentricity\s*of|latus\s*rectum|focus\s*and\s*directrix|equation\s*of\s*(?:the\s*)?(?:tangent|normal|parabola|ellipse|hyperbola|plane))\b/i,
          /\b(direction\s*(?:cosines|ratios)|angle\s*between\s*(?:two\s*)?(?:lines|planes|vectors))\b/i,
        ],
      },
    ],
  };
}

function buildMpcPhysicsSubject(): SubjectTaxonomy {
  return {
    id: 'physics',
    name: 'Physics',
    sectionAliases: ['physics', 'phy', 'engineering physics', 'part ii physics', 'section ii physics'],
    topics: [
      {
        id: 'mechanics_units_kinematics',
        name: 'Units, Dimensions, Kinematics & Laws of Motion',
        description: 'Dimensional analysis, vectors, projectile & circular motion, Newton laws, friction, work, energy, rotational dynamics',
        keywords: [
          'dimensional formula',
          'si unit',
          'projectile',
          'angular velocity',
          'centripetal',
          'friction',
          'momentum',
          'impulse',
          'moment of inertia',
          'torque',
          'kinetic energy',
          'potential energy',
          'gravitation',
          'escape velocity',
          'kepler',
        ],
        patterns: [
          /\b(dimensional\s*formula|angle\s*of\s*projection|coefficient\s*of\s*friction|moment\s*of\s*inertia|escape\s*velocity)\b/i,
        ],
      },
      {
        id: 'matter_heat_thermodynamics',
        name: 'Properties of Matter, SHM, Waves & Thermodynamics',
        description: 'Elasticity, Young modulus, surface tension, viscosity, SHM, Doppler effect, thermodynamics, Carnot engine, kinetic theory',
        keywords: [
          'youngs modulus',
          'stress',
          'strain',
          'surface tension',
          'viscosity',
          'bernoulli',
          'simple harmonic motion',
          'pendulum',
          'doppler effect',
          'resonance',
          'beat frequency',
          'carnot',
          'isothermal',
          'adiabatic',
          'specific heat',
          'entropy',
          'stefan',
        ],
        patterns: [
          /\b(simple\s*harmonic\s*motion|doppler\s*effect|carnot\s*engine|adiabatic\s*process|isothermal\s*process|surface\s*tension)\b/i,
        ],
      },
      {
        id: 'electricity_magnetism',
        name: 'Electrostatics, Current Electricity & Magnetism',
        description: 'Coulomb law, electric field & potential, capacitors, Kirchhoff laws, Wheatstone bridge, Lorentz force, Faraday law, AC circuits',
        keywords: [
          'coulomb',
          'electric field',
          'electric potential',
          'gauss law',
          'capacitance',
          'capacitor',
          'kirchhoff',
          'wheatstone bridge',
          'potentiometer',
          'magnetic field',
          'biot-savart',
          'ampere',
          'faraday',
          'self inductance',
          'mutual inductance',
          'transformer',
          'impedance',
          'reactance',
        ],
        patterns: [
          /\b(wheatstone\s*bridge|kirchhoff|capacitance\s*of|faraday(?:'s)?\s*law|lorentz\s*force|biot[- ]?savart|ac\s*circuit|power\s*factor)\b/i,
        ],
      },
      {
        id: 'optics_modern_physics',
        name: 'Ray & Wave Optics, Modern Physics & Semiconductors',
        description: 'Snell law, lenses, interference, diffraction, polarization, photoelectric effect, Bohr atom, radioactivity, p-n junction, logic gates',
        keywords: [
          'refractive index',
          'total internal reflection',
          'critical angle',
          'focal length',
          'prism',
          'interference',
          'diffraction',
          'polarization',
          'optical fiber',
          'photoelectric',
          'de broglie',
          'bohr',
          'half-life',
          'binding energy',
          'semiconductor',
          'p-n junction',
          'zener diode',
          'transistor',
          'logic gate',
        ],
        patterns: [
          /\b(refractive\s*index|total\s*internal\s*reflection|photoelectric\s*effect|de\s*broglie|half[- ]?life|p-?n\s*junction|optical\s*fi(?:bre|ber))\b/i,
        ],
      },
    ],
  };
}

function buildMpcChemistrySubject(): SubjectTaxonomy {
  return {
    id: 'chemistry',
    name: 'Chemistry',
    sectionAliases: ['chemistry', 'chem', 'engineering chemistry', 'part iii chemistry', 'section iii chemistry'],
    topics: [
      {
        id: 'atomic_bonding_periodic',
        name: 'Atomic Structure, Chemical Bonding & Periodic Table',
        description: 'Quantum numbers, Hund rule, hybridization, VSEPR, molecular orbital theory, periodic trends',
        keywords: [
          'quantum number',
          'orbital',
          'aufbau',
          'pauli',
          'hund',
          'hybridization',
          'vsepr',
          'bond order',
          'dipole moment',
          'hydrogen bond',
          'ionization enthalpy',
          'electronegativity',
          'isoelectronic',
        ],
        patterns: [
          /\b(quantum\s*numbers?|sp[23]d?|bond\s*order|ionization\s*(?:energy|enthalpy)|hybridi[sz]ation)\b/i,
        ],
      },
      {
        id: 'physical_chemistry_solutions_electro',
        name: 'Solutions, Equilibrium, Kinetics & Electrochemistry',
        description: 'Molarity, Raoult law, acids & bases, pH buffer, rate law, Arrhenius equation, Faraday laws, Nernst equation, corrosion',
        keywords: [
          'molarity',
          'molality',
          'normality',
          'raoult',
          'colligative',
          'osmotic pressure',
          'ph value',
          'buffer solution',
          'solubility product',
          'equilibrium constant',
          'rate constant',
          'half-life',
          'arrhenius',
          'faraday',
          'nernst',
          'emf',
          'galvanic',
          'electrolysis',
          'corrosion',
          'rusting',
        ],
        patterns: [
          /\b(nernst\s*equation|faraday(?:'s)?\s*law|rate\s*constant|ph\s*of\s*(?:a|the)?\s*(?:solution|buffer)|galvanic\s*corrosion|hardness\s*of\s*water)\b/i,
        ],
      },
      {
        id: 'inorganic_water_materials',
        name: 'Inorganic Chemistry, Water Technology, Polymers & Metallurgy',
        description: 'Coordination complexes, IUPAC naming, water hardness EDTA, zeolites, alloys, polymers, fuels',
        keywords: [
          'coordination',
          'ligand',
          'chelate',
          'hardness of water',
          'edta',
          'zeolite',
          'calgon',
          'metallurgy',
          'ore',
          'blast furnace',
          'alloy',
          'brass',
          'bronze',
          'polymer',
          'bakelite',
          'nylon',
          'teflon',
          'pvc',
          'vulcanization',
          'octane number',
          'cetane number',
        ],
        patterns: [
          /\b(temporary\s*hardness|permanent\s*hardness|coordination\s*number|bakelite|nylon|teflon|vulcani[sz]ation|octane\s*number)\b/i,
        ],
      },
      {
        id: 'organic_chemistry_biomolecules',
        name: 'Organic Chemistry & Biomolecules',
        description: 'IUPAC nomenclature, isomerism, SN1/SN2, aldehydes, ketones, carboxylic acids, amines, carbohydrates, amino acids',
        keywords: [
          'iupac',
          'isomer',
          'enantiomer',
          'markovnikov',
          'cannizzaro',
          'aldol',
          'esterification',
          'saponification',
          'phenol',
          'aniline',
          'diazonium',
          'sn1',
          'sn2',
          'carbohydrate',
          'amino acid',
          'peptide',
        ],
        patterns: [
          /\b(iupac\s*name|aldol\s*condensation|cannizzaro|markovnikov|sn1|sn2|carboxylic\s*acid)\b/i,
        ],
      },
    ],
  };
}

function buildEcetAndEapcetTaxonomies(): Record<string, ExamTaxonomy> {
  const mathSubj = buildMpcMathematicsSubject();
  const phySubj = buildMpcPhysicsSubject();
  const chemSubj = buildMpcChemistrySubject();

  const branchSubjects: Record<'cse' | 'ece' | 'eee' | 'mech' | 'civil', SubjectTaxonomy | undefined> = {
    cse: withAdditionalAliases(GATE_TAXONOMY.subjects.find((s) => s.id === 'computer_science'), [
      'cse',
      'computer science',
      'computer science and engineering',
      'computer science & engineering',
      'core engineering cse',
    ]),
    ece: withAdditionalAliases(GATE_TAXONOMY.subjects.find((s) => s.id === 'electronics_communication'), [
      'ece',
      'electronics',
      'electronics and communication',
      'electronics & communication engineering',
      'core engineering ece',
    ]),
    eee: withAdditionalAliases(GATE_TAXONOMY.subjects.find((s) => s.id === 'electrical_engineering'), [
      'eee',
      'electrical',
      'electrical and electronics',
      'electrical & electronics engineering',
      'core engineering eee',
    ]),
    mech: withAdditionalAliases(GATE_TAXONOMY.subjects.find((s) => s.id === 'mechanical_engineering'), [
      'mech',
      'me',
      'mechanical',
      'mechanical engineering',
      'core engineering mech',
    ]),
    civil: withAdditionalAliases(GATE_TAXONOMY.subjects.find((s) => s.id === 'civil_engineering'), [
      'civil',
      'ce',
      'civil engineering',
      'core engineering civil',
    ]),
  };

  const allEcetSubjects: SubjectTaxonomy[] = [
    mathSubj,
    phySubj,
    chemSubj,
    ...Object.values(branchSubjects).filter((s): s is SubjectTaxonomy => Boolean(s)),
  ];

  const makeEcet = (examId: string, examName: string): ExamTaxonomy => ({
    examId,
    examName,
    subjects: allEcetSubjects,
  });

  const result: Record<string, ExamTaxonomy> = {
    'ap-ecet': makeEcet('ap-ecet', 'AP ECET'),
    'tg-ecet': makeEcet('tg-ecet', 'TG ECET'),
    'ts-ecet': makeEcet('tg-ecet', 'TG ECET'),
    ecet: makeEcet('ecet', 'AP / TG ECET'),
    'ap-eapcet': { examId: 'ap-eapcet', examName: 'AP EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    'ap-eamcet': { examId: 'ap-eapcet', examName: 'AP EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    'tg-eapcet': { examId: 'tg-eapcet', examName: 'TG EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    'ts-eapcet': { examId: 'tg-eapcet', examName: 'TG EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    'tg-eamcet': { examId: 'tg-eapcet', examName: 'TG EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    'ts-eamcet': { examId: 'tg-eapcet', examName: 'TG EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    eapcet: { examId: 'eapcet', examName: 'AP / TG EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
    eamcet: { examId: 'eapcet', examName: 'AP / TG EAPCET', subjects: [mathSubj, phySubj, chemSubj] },
  };

  for (const statePrefix of ['ap-ecet', 'tg-ecet'] as const) {
    const label = statePrefix === 'ap-ecet' ? 'AP ECET' : 'TG ECET';
    for (const [branch, subj] of Object.entries(branchSubjects)) {
      if (!subj) continue;
      result[`${statePrefix}-${branch}`] = {
        examId: `${statePrefix}-${branch}`,
        examName: `${label} (${branch.toUpperCase()})`,
        subjects: [mathSubj, phySubj, chemSubj, subj],
      };
    }
  }

  return result;
}

// ── Registry & Query Helpers ────────────────────────────────────────────────

const RRB_NTPC_TOPIC_EXTENSIONS: Record<string, SscTopicPatternAddition> = {
  history: {
    keywords: ['sangam', 'gupta', 'mughal', 'harappa', 'buddhist', 'jain', 'vellore', 'rebellion', 'satyagraha'],
    patterns: [
      /\b(sangam|vedic|pathas|post-gupta|gupta|bhukti|princely ruler|princely state|representative assembly|paika rebellion|santhal(?: hool| rebellion)?|hool diwas|chuar rebellion|bhil rebellion|poligars?|rebelled against|singphos|ramoshi|khond uprising|uprising|bisoi|young raja|1857 rebellion|sanyasi|fakir|bhawani pathak|devi choudhurani|devi movement|wahabi movement|faraizi movement|aligarh movement|singh sabha|shakas|parthians?|kushana|bactrian|demetrius|indo-greek|heliodorus|satyagraha|freedom struggle|freedom fighter|pazhassi raja|vijaya(?:nagara)?|bahmani|rashtrakuta|satavahana|chola|pala|pallava|chalukyas?|badami|maitraka|dhruvasena|shiladitya|harsha(?:vardhana)?|ashokan?|khandagiri|gumpha|teerthankar|dholavira|brahmadeya|sabha assemblies|indus valley|harappans?|neolithic|mesolithic|pala?eolithic|acheulian|iron age|archaeological|indus|revolt of 1857|revolts? before 1857|viceroy|governor[- ]general|moderates|extremist phase|extremist ideology|indian nationalism|congress leaders|self-government|drain of wealth|womesh chandra|bonnerjee|vidyasagar|narayana guru|grand old man of india|lala lajpat rai|kundara proclamation|aurobindo|bande mataram|sati regulation|1856|1878|1915 committee|Charter(?:ed)?|Charter renewal|board of control|vernacular press act|arms act|high courts act|municipal corporations?|indian national army|subhas chandra bose|khudai khidmatgar|red shirt movement|alipore bomb|radical rationalist|social reforms?|social reformer|mahalwari|nizam of hyderabad|nanotavi|deoband|paramhansa mandali|birsa munda|inter-caste and inter-religious marriages|ancient india|medieval india|bengali poet|poet(?:ry)?|ultabasi|ulatbansi|gyaneshwar|gitanjali|godaan|midnight's children|tuhfat-ul-muwahhidin|malabari|gatha saptasati|ambai|tamil novel|chandela|kandariya mahadev|adichie|poetry collection|british (?:used|rule|india|social|plantations|education|control)|india['’]s foreign trade|english education|indian universities act|inc session|indianisation|industrial revolution|colonial|east india company|dutch|french in india|pon?dicherry|yanaon|chandernagore|fort st george|cochin|portuguese|dynasty|emperor|delhi sultans?|diwan-i-arz|siraj-ud|mir jafar|mir qasim|awadh|sher shah|shahjahan|mansabdars?|akbar nama|mrga-pasi-sastra|13th century|byzantium|silk production|magadha|voharikas|vasco da gama|periplus|kayastha|one god, one caste|abhidhamma pitaka|pitaka|jataka|buddh(?:a|ist)|enlightenment|nirvana|visuddhimagga|tolkappiyam|tamil grammar|jain(?:ism)?|bhimbetka|hampi|temples?|temple architecture|privy purses|warli|pithora|kathputli|puppet show|puppetry|karakattam|yakshagana|bharatanatyam|odissi dance|lai haraoba|war dance|traditional dance|gateway of india|jahangiri mahal|agra fort|classical theatre|classical indian drama|musicals? instruments?|vadya|gharanas?|thumri|variyams|home rule league|tilak|prince of wales|network of railways|in 1[5-9]\d\d|in 19[0-7]\d)\b|सातवाहन|फ़कीर-सन्या/i,
    ],
  },
  geography: {
    keywords: ['coastline', 'coastal plain', 'tributary', 'biosphere', 'national park', 'pass', 'monsoon', 'plateau'],
    patterns: [
      /\b(coastal plains?|coastline|coromandel|northern circar|kachchh|kathiawar|western coast|eastern coast|geographical feature|total length of|mainland distance|longitudinal extent|latitudinal extent|prime meridian|mahanadi|godavari|krishna river|kaveri|narmada|tapi|brahmaputra|indus|ganga|gangotri|indo-gangetic|himalayan ranges?|himalayan peak|himalayas?|shivalik|satpura|aravalli|nilgiri|western ghats|eastern ghats|northern plains?|older alluvium|alluvium|bhangar|khadar|floodplains|deccan plateau|thar desert|tropic of cancer|soils?|land degradation|land use category|culturable wasteland|pastures and grazing|suitable for agriculture|agroclimatic|monsoons?|rain-shadow|hot weather season|blossom shower|western.*disturbance|cyclonic disturbances?|climate classification|equable climate|climate change|\bnapcc\b|seasons? on the earth|torrid|vertical rays of the sun|coral reef|saline wetland|montane forest|littoral forests?|taiga|mediterranean|national forest policy|wildlife sanctuar(?:y|ies)|wildlife protection act|tiger reserve|tiger safari|biosphere reserve|red data book|census|city with a population|tier i city|kanpur|type of town|distribution of population|sparse population|dispersed settlements|tribal settlements?|tribes?\b|farming\b|crop\b|aus|aman|boro|jhum|agro-forestry|plantation agriculture|waterlogged|natural vegetation|type of vegetation|sal, teak|evergreen dense|deciduous vegetation|rainfall|birch and rhododendrons|taanka|water conservation|soil erosion|wind erosion|desert depression|chemical weathering|weathering process|peeling of rock|disintegration of rocks|river meandering|ox-bow lakes?|sea margins|low and high tide|irrigation|groundwater|cultivable command area|coal|coalfield|oilfield|pipeline|hvj pipeline|bharatmala|golden quadrilateral|expressway|hydro electric|water power station|thermal power plant|wind energy|multipurpose|river valley project|balimela|power projects?|dam\b|bokaro steel|steel city|mineral-based|longest river|originates|drainage pattern|renewable energy|non-renewable|islands?|andaman|minicoy|maldives|lakshadweep|indian ocean|palk strait|gulf of mannar|mcmahon line|date line|landlocked|southern hemisphere|south america|which continent|which mountain|lies to the (?:north|south|east|west) of|to the southeast of india|direction of india|westernmost|easternmost|territorial waters|nautical miles|three countries|international borders?|land border with india|province of pakistan|volcanism|volcanoes|tectonic plates|divergent boundaries|tsunamis|landslides|seismic waves?|earthquakes?|earth['’]s interior|earth completes one rotation|carbon dioxide|atmospheric carbon|spoken in|spoken mainly in|languages?|kumaoni|konkani|lahaulas|pangwala|konyak|bhil tribal|gond community|jerawa|jarawa|bhutan|national highway|national waterways|inland waterways|road transport|mode of transport|metro line|metro rail|international airport|industrial corridor|highest elevation point|highest railway bridge|inuvik port|artificial.*lake|chilika lake|pulicat lake|barapani lake|lake.*shillong|lake.*rajasthan|forest-?dwelling)\b/i,
    ],
  },
  polity: {
    keywords: ['constitution', 'article', 'fundamental rights', 'amendment', 'panchayat', 'municipality', 'citizenship'],
    patterns: [
      /\b(which(?: of the following)? articles?|constitutional amendment|urban local|local (?:self[- ])?government|local bodies|notified area committee|subordinate courts?|lok adalats?|lokpal|lokayukta|chief judicial magistrate|judicial review|judicial activism|juvenile justice|imprisonment term|judicial service|parliamentary committees?|financial committee|ministerial hierarchy|ministerial selection|reward for loyalty|ministers of state|union council of ministers|union public service commission|\bupsc\b|central services|all-india services|mission karmayogi|union and state governments?|jointly controlled|section 498a|indian penal code|ipc\b|\brera\b|real estate.*act|mines act|1909 act|montagu[–-]chelmsford|indian civil service|backward classes commission|election commissioner|legal enforceability|statutory status|tribunals?|service-related matters|right to (?:public services|information)|\brti\b|public information officer|citizen(?:ship)?|obligation of citizens|human rights|co-?operative societ(?:y|ies)|national development council|president of india|lok sabha|rajya sabha|state legislature|supreme court|high court|panchayats?|reserved seats|municipal corporations?|municipalit(?:y|ies)|fundamental (?:rights|duties)|right against exploitation|directive principles?|dpsp|ordinance|writ|(?:fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) schedule|scheduled areas|governor['’]?s regulations|tribal advisory council|linguistic basis|union territories|union territory|indian union|administrative jurisdiction|bharatiya janata|assembly elections?|supervising all polling|central armed police force|civil aviation|university grants commission|kkgs|khadi)\b/i,
    ],
  },
  economics: {
    keywords: ['unemployment', 'inflation', 'gdp', 'rbi', 'repo rate', 'niti aayog', 'five year plan', 'poverty', 'fta'],
    patterns: [
      /\b(unemployment rate|unemployed|usual status|employment-unemployment|free trade agreement|\bfta\b|foreign investments?|infant mortality rate|total fertility rate|family health survey|gender inequality index|demographic (?:history|profile)|life expectancy|main worker|working population|final good|gross domestic product|\bgdp\b|national income|among the economies|india['’]s economy|(?:at|around) the time of independence|before independence|eve of independence|british economic|export-led|food security|\brbi\b|bank of madras|new development bank|industrial finance corporation|ifci\b|\bpacs\b|credit societies|fiscal policy|monetary policy|repo rate|reverse repo|government deposit|demonetisation|securities transaction tax|poverty|microfinance|balance of payments|human development|gender equality|\bhdi\b|telecom (?:sector|policy)|capital expenditure|\bcapex\b|financial year \d{4}|union budget|pay commission|economic (?:reforms|activities|package)|economic activit(?:y|ies)|1991|covid-19 pandemic|future of jobs report|world economic forum|liberalis(?:ed|ation)|economic survey|inflation|market for|rural development|rural distress|rural education|rural prosperity|community development programme|rlegp|irdp|nrlm|aajeevika|land tenure|national seeds policy|agriculture policy|food grain|\bsfpp\b|privatisation|disinvest(?:ment|ed)?|private sector|private limited|public enterprises?|public sector|which (?:of the following )?sectors?|natural products into manufactured goods|statutory corporation|public-private|\bppp\b|special economic zones?|\bsez\b|sector importance|cluster development|tertiary activit(?:y|ies)|quaternary activit(?:y|ies)|electricity generation|electricity transmission|electricity to all households|biogas plants|vadhavan port|delhi metro|surface transport|air transport|freight movement|transportation systems|peripheral expressway|dfccil|one state, one rrb|aatma nirbhar|national commission on farmers|population by 2036|msme|exported which type|trade structure|make in india|pm gati|pm e-drive|social protection|infrastructure|lakh crore|infosys|vodafone|decathlon)\b/i,
    ],
  },
  general_science: {
    keywords: ['ms word', 'ms excel', 'ms powerpoint', 'cpu', 'ram', 'rom', 'virtual memory', 'operating system', 'keyboard shortcut', 'phylum', 'valency'],
    patterns: [
      /(?:ctrl|alt|shift)\s*\+|oldname\.txt|\b(?:paste copied content|shortcut key|dialog box|focus to the next|desktop computers?|desktop background|wallpaper|double-click|screen resolution|control panel|web browser|http status code|central processing unit|\bcpu\b|virtual memory|cache memory|primary memory|fifo scheduling|scheduling algorithms|convoy effect|process is executed|virtual reality|slide master|ms[- ]?powerpoint|powerpoint|microsoft word|ms[- ]?word|ms[- ]?excel|ms office|wordpad|file explorer|file systems?|file management|windows (?:os|\d+|applications|computer)?|ms windows|when renaming.*in.*windows|renam(?:e|es|ing) a file|filename|subfolders?|organizing files|organise files|files organized|recycle bin|accidentally deleted|cut and paste|delete key|create an empty file|create (?:a )?(?:new )?folder|creating a file or folder|unix-based|linux os|von neumann|harvard architecture|ebcdic|ascii|\bman\b.*networking|optical character recognition|\bocr\b|digital signal|audio output|digital literacy|input and output devices?|input (?:and output )?device|output devices?|storage devices?|full form of cd|binary system|spreadsheet|email attachments|motherboard|hard disk|\bram\b|\brom\b|firewall|network protocol|keyboard|system configuration tool|alt to close|function key)\b|['‘"]?pcb['’"]?\s+stand for/i,
      /\b(phylum|taxonomic|mitotic|mitosis|meiosis|chemical (?:change|reaction)|osmosis|particles of a substance|heated|sour taste|solubility|p-?block|s-?block|d-?block|actinoid|lanthanoid|representative elements|unknown element|body-centered cubic|lattice|pH|multiple proportions|definite proportions|conservation of mass|dalton['’]s atomic|mendeleev|bohr[–-\s]+bury|electron configurations?|gold foil|disproportionation|limiting reagent|moles? of|phenol|lyophilic|gibbs free energy|spontaneous process|methane with chlorine|alkoxide|alkyl halide|\bsn2\b|lassaigne|synthetic polymer|polymer|calcium sulphate|combustion|gas stove flame|airtight container|flushed with nitrogen|aerosol propellants|freon|montane|montreal protocol|artificially produced elements|neptunium|plutonium|tetrachloromethane|hydrogen\b|neutrons?|meissner effect|state of matter|synapse|neurons?|nerve impulses?|cardiomyocytes|cardiac conduction|pacemaker|renal physiology|nephron|gastrointestinal|alveoli|chronic disease|eating disorder|immunodeficiency syndrome|\baids\b|lung volumes|breathing|muscle fibres|holozoic nutrition|roughage|bile production|insulin granules|penicillin|plant root|trichomes|meristematic|parenchyma|fabaceae|gas exchange|photosynthesis|respiration|respiratory|chlorophyll|chromosomes?|human genome|complete sequencing|genetic variation|trophic levels?|enzyme|hormone|vitamin\s*[a-z0-9]*|carbohydrates?|dietary fibre|lipid|fatty acids?|proteins?|biomolecules?|amino acids?|peptide bonds?|polysaccharide|diazonium|hypochlorite|bleaching|conjugate base|metallurgy|carbonate|balanced equation|ionic bonding|dobereiner|periodic law|periodic table|metallic character|atomic (?:number|radius|theory)|largest atomic|compound\b|colloid|valency|acid(?:ic)?|alkali|haber process|catalyst|oxygen transport|sweetener|malaria|protozoa|plasmodium|heredity|endemic species|angiosperms?|sexual reproduction|plasticity in plants|sclerenchyma|false ribs|facial bones|skeleton|kinetic energy|potential energy|si units?|system of units|base and derived units|dimensional formula|dimension of|unit of the dimension|its dimension|metrology|significant figures|triple point|celsius scale|thermometric|thermometer|voltmeter|electric circuits?|electric field|electronics?|filaments?|electric bulbs?|vary the resistance|resistors?|resistivity|electrical transmission|one curie|one carat|decibel|speed of sound|sound intensit(?:y|ies)|acoustic waves?|faster than the speed of sound|infrasound|huygens|wavefront|sinusoidal wave|crest of a wave|waves in a string|diathermic|thermodynamic|stefan-?boltzmann|self-induction|elementary charge|amp[eè]re|electrodynamic|lenz['’]s law|induced current|magnetic field|critical angle|optical fibre|refraction|concave|convex|ohms?|newtonian mechanics|action and reaction|buoyancy|fluid|friction|frictional force|impulse\b|magnitude and direction|dimension in mass|specific heat|black bodies|internal energy|early atmosphere|greenhouse gases?|galaxy|galaxies|planet formation|planets were formed|water pollutant|biological disasters|nuclear disasters|preventive measure|astronaut|space station|chandrayaan|lvm-3|satellite|\bisro\b|nasa\b|cv raman|national science day|stethoscope|cell wall|digestive|blood pressure|density)\b|CH[₃3]COO/i,
    ],
  },
  current_affairs_static_gk: {
    keywords: ['railway zone', 'smart cities', 'world cup', 'olympics', 'awards', 'festival', 'dance form'],
    patterns: [
      /\b202[3456]\b|\b(railway zone|headquarters of.*railway|golden globe|pulitzer|grammy|nobel|padma\b|booker\b|goya award|swaminathan.*award|honours in|ecowas|wpl\b|ipl\b|us open|ranji trophy|verstappen|formula 1|sea games|sports terms|cricket|smart cities mission|belt and road|para athletics|national games|asian games|commonwealth games|world cup|national record.*weightlifting|ranked .* in the|index (?:202\d|of)|as of (?:january|february|march|april|may|june|july|august|september|october|november|december)\b|by 20(?:25|28|30|36)\b|yojana|rurban mission|nrhm|viksit bharat|nuclear energy mission|nuclear project|satcom market|defence production|mission launched|time earth awards|united nations|unesco|world bank|world health (?:organization|summit)|web summit|drdo|ulpgm|lca mk1a|light combat aircraft|missile|naval exercise|heauv|autonomous underwater|tropex|exercise iniochos|iniochos|national cleanliness|clean air plan|air quality|green hydrogen|hydrogen transportation|compressed bio gas|icar\b|genome-?(?:edited|based) rice|turmeric variety|agricultural robot|plant diseases|fluorescent sensor|alzheimer|magnetic resonance imaging|\bmri\b|ai[-‑ ]?(?:based|powered|driven)|viral vector|bhashini|nproud|ecourts|e-?sehat|prismix|idris|clock tower|eklavya model|chairmanship|foundation stone|operation (?:brahma|shield)|pravasi bharatiya|buddha purnima|world clean energy|world wildlife|army day|kyoto protocol|basel convention|stockholm convention|paris agreement|convention on biological diversity|apec\b|bobp-igo|intergovernmental negotiating|federal chancellor|m23 rebel|2africa|undersea cable|expo|nehru yuva|pope\b|cardinal|indian cinema|mainstream films|documentaries|chief economic adviser|abbreviations? is correctly|intergenerational equity|sustainable development|disaster management|jarawa tribe|tribal art|gond painting|saura painting|phad painting|golden temple|painting.*indian state|festival.*indian state|folk dance|classical dance|popular novel|trilogy\b|malgudi|amazon\.in|modi decade|author wrote|player of the year|one nation, one|one-stop centre|pm svanidhi|pm ji-van|organic fish cluster|mass drug administration|milestone did|which (?:of the following )?countr(?:y|ies) (?:became|will restrict|held)|algeria.*bank)\b|\bcar[-‑]?t\b/i,
    ],
  },
  analogy: {
    keywords: ['triad', 'number-pairs', 'related in the same way', 'same pattern'],
    patterns: [
      /\b(select the (?:triad|pair|set) (?:that|which|in which)|in the following (?:triads?|number-pairs)|follows the same (?:pattern|relationship)|related to each other in the same way|is related to .* in a certain way|in the same way,?\s*.*is related to|to which of the following is .* related)\b/i,
    ],
  },
  classification: {
    keywords: ['does not belong', 'odd one out'],
    patterns: [
      /\b(does not belong to that group|based on the english alphabetical order.*does not belong|select the odd|different from the (?:other three|rest)|four (?:words|letter-clusters|numbers|pairs) have been given)\b/i,
    ],
  },
  series: {
    keywords: ['symbol series', 'left to right', 'immediately preceded', 'letter-cluster pair', 'letter-number cluster'],
    patterns: [
      /\(left\).*(?:\(right\)|numbers|words|symbols)|\b(number and symbol series|words given below|five,?\s*three-?digit numbers|based on the (?:five|following),?\s*(?:three|four)-?digit numbers|(?:added (?:to|for)|subtracted from) each (?:even|odd) digit|each of the digits in the number|each vowel in the word|immediately preceded by a|which of the following letter(?:-?number)? clusters|letter-?clusters?|based on the english alphabetical order)\b/i,
      /\b(?:what (?:should|will) come in (?:the )?place of (?:the )?(?:\?|question mark)(?!.*equation)|closest approximate value.*question mark)\b/i,
    ],
  },
  coding_decoding: {
    keywords: ['letter codes', 'number/symbol', 'conditions apply'],
    patterns: [
      /\b(group of (?:numbers(?:\/|\s+and\s+)symbols|letters) is coded|what will be the code for|coded as per the (?:codes|table) given below|in a certain code language,\s*['‘"]?[a-z]+['’"]?\s+is (?:written|coded) as)\b/i,
    ],
  },
  logical_reasoning: {
    keywords: ['interchange', 'statements and conclusions', 'seating arrangement', 'blood relation', 'direction'],
    patterns: [
      /(?:signs?\s+['‘"]?[+\-×÷]['’"]?\s+and\s+['‘"]?[+\-×÷]['’"]?|stands for\s+['‘"]?[+\-×÷]|means\s+['‘"]?[+\-×÷]|\b(?:what (?:should|will) come in (?:the )?place of (?:the )?(?:\?|question mark).*equation)\b)|परस्पर बदल दिया जाए/i,
      /\b(read the given statements? and conclusions?|courses of action|syllogism|kept one over the other|(?:seven|six|eight|five) (?:boxes|people|friends|persons)|each of [a-z],\s*[a-z],\s*[a-z]|scored different marks|have different heights|has an exam on (?:a )?different days?|starting (?:from|on) monday|different floors? of the (?:same )?building|lowermost floor|sitting (?:around|in a (?:circle|row|straight line))|start(?:s|ed)? from point|turn(?:s|ed)? (?:left|right)|walks \d+ (?:m|km) towards|to the (?:north|south|east|west) of (?:town|point|village)|how is .* related to|is the (?:son|daughter|wife|husband|mother|father|brother|sister) of)\b|two statements numbered \(i\) and \(ii\)/i,
    ],
  },
  arithmetic: {
    keywords: ['upstream', 'downstream', 'simple interest', 'compound interest', 'pipe', 'train', 'average', 'ratio', 'percentage', 'profit', 'loss', 'work'],
    patterns: [
      /\d+(?:\.\d+)?\s*%|\b(simple interest|compound interest|compounded (?:annually|half-yearly|quarterly)|against the stream|with the stream|speed of the stream|total distance travelled by boat|train [a-z]? leaves|water tank can be filled|cistern|water is leaking|tap can fill|pipes? of the same capacity|pipe [a-z]? can fill|can do a (?:job|work|piece of work)|works alone for \d+ days|together can (?:do|complete|paint|finish|build)|alone can (?:do|complete|paint|finish)|in how many days|lay railway track|buys?\b.*\bcost of each|cost of \d+ .* together is|cost price|selling price|marked price|profit|loss|discount|which of the following ratios|mean propost?ional|proportion of|distributed (?:the )?(?:\w+\s+){0,2}(?:among|between)|arithmetic mean|average (?:of|runs|age|weight|marks|salary)|first reduced by|salary|is equal in value to|present age|years? ago.*age|times.*age|exceeds.*age|driving at \d+ km|normal speed|minutes late|has to reach .* km away|walks to a viewpoint|cycling for \d+ hour|apples and mangoes|weightage of \d+)\b|(?:withdrew|notes of) ₹|पिता की आयु/i,
      /\b[a-z]\s*:\s*[a-z]\s*=\s*\d+\s*:\s*\d+|\d+\s*:\s*\d+\s*:\s*\d+|\d+(?:\.\d+)?\s*[×÷]\s*\d+(?:\.\d+)?\b/i,
    ],
  },
  number_system: {
    keywords: ['hcf', 'lcm', 'prime numbers', 'three-digit numbers', 'even digit', 'odd digit', 'divisible'],
    patterns: [
      /\b(h\.?c\.?f\.?|l\.?c\.?m\.?|i\.?c\.?m\.?|identical containers|number of prime numbers|consecutive (?:natural|even|odd) numbers|sum of (?:two|three|five) numbers|sum of the square of two|product of two (?:positive )?numbers|numbers? divides?|greatest number (?:that|which|by which)|largest \w+ digit number which when divided|greatest number that divides|largest number which divides|leaving remainders?|leaves remainders?|ring(?:s|ing)? at intervals of|divided into planks|square tiles required|equivalent fraction|fraction equivalent to|express .* in the form|one-third of a number|find the (?:sum of the digits|value of)|evaluate \d+|simplif[iyts]|simphiy|simpliy|solve\s*:|solve the following|the simplified value|the value [o0]f\b|which of the following statements is correct)\b|\bthe value 0f\d|\d+[⁻⁰-⁹]+\s*[÷×]|\+16-8\)/i,
    ],
  },
  geometry: {
    keywords: ['supplementary angle', 'complementary angle', 'triangle', 'circle', 'chord', 'tangent', 'cyclic quadrilateral'],
    patterns: [
      /△[a-z]{2,3}|∠[a-z]{1,3}|[a-z]\s*~\s*[a-z]|\b(supplementary angles?|complementary angles?|interior angle|exterior angle|bisector|cyclic quadrilateral|quadrilateral|trapezium|rhombus|parallelogram|rectangle|rectangular|heptagon|pentagon|hexagon|octagon|polygon|concentric circles?|similar (?:triangles?|to)|isosceles|equilateral|right[- ]angled triangle|is parallel to|transversal\b|bc\s*\|\|\s*ad|ab\s*\|\|\s*dc|measure of [∠lz]?[a-z]{3}|poles? of height|level ground|distance between (?:their|the) tops?)\b/i,
    ],
  },
  trigonometry: {
    keywords: ['angle of elevation', 'angle of depression', 'ladder', 'leaning against'],
    patterns: [
      /\b(cosec\d*|cot\s*[a-z0θ\d]*|cos\s*[a-z0θp\d]*|sin\s*[a-z0-9θ]*|tan\s*[a-z0θ\d]*|ladder .* leaning against|kite is flying at the height|vertical (?:post|stick).*casts a shadow|casts a shadow|vertical post.*broken|length of a vertical rod and its shadow|angle made by a point on the ground|makes an angle of|angle of elevation|angle of depression)\b/i,
    ],
  },
  mensuration: {
    keywords: ['hollow spherical shell', 'metallic box', 'internal and external radii'],
    patterns: [
      /cm[²³]|m[²³]|weight\s*\(in kg\)|\b(hollow spherical shell|open metallic box|internal and external radii|hemisphere|semicircle|conical vessel|base radius|volume of|surface area|curved surface|total surface area|rectangular\s*fed)\b/i,
    ],
  },
  algebra: {
    keywords: ['both roots common', 'quadratic equations', 'polynomial'],
    patterns: [
      /\b(both roots (?:in )?common|roots of (?:the )?quadratic|roots of x|find (?:the )?roots of|sum and product of the roots|varies directly|unknown number|replace both question marks|quadratic equations?|linear equations?|cost of \d+ pens and \d+ pencils|sum of the ages of ramesh|rate of \S*\(x|in his pocket)\b|\bsimplify:\s*[a-z]\(|a[2²?]\s*\+\s*[b6][2²]|x?['²?]\+3x/i,
    ],
  },
  data_interpretation: {
    keywords: ['median', 'mode', 'standard deviation', 'mean', 'marks scored'],
    patterns: [
      /\b(what is the (?:median|mean|mode|range|variance) of|find the (?:mean|median|mode) (?:for|of)|median of the (?:observations|data)|mean of the (?:observations|data|following distribution)|mean of (?:two|three|four|five|\d+) numbers|mode of the (?:observations|data|following data)|marks (?:scored|obtained) by \d+ students|class\s+frequency|no\.\s*of students)\b/i,
    ],
  },
};

function buildRrbNtpcSubjects(): SubjectTaxonomy[] {
  const sourceIds = ['general_awareness', 'quantitative_aptitude', 'general_intelligence_reasoning'];
  return sourceIds
    .map((srcId) => SSC_CGL_TAXONOMY.subjects.find((s) => s.id === srcId))
    .filter((s): s is SubjectTaxonomy => Boolean(s))
    .map((subj) => {
      const topics = subj.topics.map((topic) => {
        const ext = RRB_NTPC_TOPIC_EXTENSIONS[topic.id];
        if (!ext) return topic;
        return {
          ...topic,
          keywords: [...(topic.keywords || []), ...(ext.keywords || [])],
          patterns: [...(topic.patterns || []), ...ext.patterns],
        };
      });

      if (subj.id === 'quantitative_aptitude') {
        return {
          ...subj,
          id: 'mathematics',
          name: 'Mathematics',
          sectionAliases: ['mathematics', 'maths', 'math', 'quantitative aptitude', 'quant', 'numerical ability'],
          topics,
        };
      }
      return { ...subj, topics };
    });
}

const RRB_NTPC_SHARED_SUBJECTS = buildRrbNtpcSubjects();

export const RRB_NTPC_TAXONOMY: ExamTaxonomy = {
  examId: 'rrb-ntpc',
  examName: 'RRB NTPC',
  subjects: RRB_NTPC_SHARED_SUBJECTS,
};

function buildRrbNtpcTaxonomy(examId: string, examName: string): ExamTaxonomy {
  return { examId, examName, subjects: RRB_NTPC_SHARED_SUBJECTS };
}

const TAXONOMY_REGISTRY: Record<string, ExamTaxonomy> = {
  'ssc-chsl': SSC_CHSL_TAXONOMY,
  'ssc-chsl-tier1': SSC_CHSL_TIER1_TAXONOMY,
  'ssc-chsl-tier2': SSC_CHSL_TIER2_TAXONOMY,
  'ssc-cgl': SSC_CGL_TAXONOMY,
  'ssc-cgl-tier1': SSC_CGL_TIER1_TAXONOMY,
  'ssc-cgl-tier2': SSC_CGL_TIER2_TAXONOMY,
  'ssc-mts': SSC_CHSL_TAXONOMY,
  gate: GATE_TAXONOMY,
  'gate-da': GATE_DA_TAXONOMY,
  ...buildGateDisciplineTaxonomies(),
  ...buildEcetAndEapcetTaxonomies(),
  'rrb-ntpc': RRB_NTPC_TAXONOMY,
  'rrb-ntpc-grad-cbt1': buildRrbNtpcTaxonomy('rrb-ntpc-grad-cbt1', 'RRB NTPC (Graduate CBT 1)'),
  'rrb-ntpc-grad-cbt2': buildRrbNtpcTaxonomy('rrb-ntpc-grad-cbt2', 'RRB NTPC (Graduate CBT 2)'),
  'rrb-ntpc-ug-cbt1': buildRrbNtpcTaxonomy('rrb-ntpc-ug-cbt1', 'RRB NTPC (Under Graduate CBT 1)'),
  'rrb-ntpc-ug-cbt2': buildRrbNtpcTaxonomy('rrb-ntpc-ug-cbt2', 'RRB NTPC (Under Graduate CBT 2)'),
  'upsc-cse': examTaxonomiesJson.taxonomies['upsc-cse'] as unknown as ExamTaxonomy,
  'banking-po': examTaxonomiesJson.taxonomies['banking-po'] as unknown as ExamTaxonomy,
  cgpdtm: examTaxonomiesJson.taxonomies['cgpdtm'] as unknown as ExamTaxonomy,
};

/**
 * Register or override an exam taxonomy dynamically.
 */
export function registerExamTaxonomy(taxonomy: ExamTaxonomy): void {
  TAXONOMY_REGISTRY[taxonomy.examId.toLowerCase()] = taxonomy;
}

/**
 * Retrieve the taxonomy for a given exam identifier.
 */
export function getExamTaxonomy(examId?: string): ExamTaxonomy | null {
  if (!examId) return null;
  const normalized = examId.toLowerCase();
  if (TAXONOMY_REGISTRY[normalized]) return TAXONOMY_REGISTRY[normalized];

  // Normalize ECET / EAPCET state-branch / year-prefixed paper IDs (e.g. 'ap-ecet-2025-cse', 'ts-ecet-ece')
  const ecetBranchMatch = normalized.match(/^(ap|tg|ts)-ecet(?:-\d{4})?-(cse|ece|eee|mech|civil)(?:-.*)?$/);
  if (ecetBranchMatch) {
    const state = ecetBranchMatch[1] === 'ts' ? 'tg' : ecetBranchMatch[1];
    const branchKey = `${state}-ecet-${ecetBranchMatch[2]}`;
    if (TAXONOMY_REGISTRY[branchKey]) {
      return TAXONOMY_REGISTRY[branchKey];
    }
  }
  if (/^(?:ts|tg)[-_ ]?ecet/i.test(normalized)) return TAXONOMY_REGISTRY['tg-ecet'];
  if (/^ap[-_ ]?ecet/i.test(normalized)) return TAXONOMY_REGISTRY['ap-ecet'];
  if (/^(?:ts|tg)[-_ ]?(?:eapcet|eamcet)/i.test(normalized)) return TAXONOMY_REGISTRY['tg-eapcet'];
  if (/^ap[-_ ]?(?:eapcet|eamcet)/i.test(normalized)) return TAXONOMY_REGISTRY['ap-eapcet'];

  // Specific check for SSC CHSL/CGL Tiers: e.g. 'ssc-chsl-tier1', 'ssc-cgl-tier-1'
  if (normalized.startsWith('ssc-chsl') && (normalized.includes('tier1') || normalized.includes('tier-1'))) {
    return TAXONOMY_REGISTRY['ssc-chsl-tier1'] || SSC_CHSL_TAXONOMY;
  }
  if (normalized.startsWith('ssc-chsl') && (normalized.includes('tier2') || normalized.includes('tier-2'))) {
    return TAXONOMY_REGISTRY['ssc-chsl-tier2'] || SSC_CHSL_TAXONOMY;
  }
  if (normalized.startsWith('ssc-cgl') && (normalized.includes('tier1') || normalized.includes('tier-1'))) {
    return TAXONOMY_REGISTRY['ssc-cgl-tier1'] || SSC_CHSL_TAXONOMY;
  }
  if (normalized.startsWith('ssc-cgl') && (normalized.includes('tier2') || normalized.includes('tier-2'))) {
    return TAXONOMY_REGISTRY['ssc-cgl-tier2'] || SSC_CHSL_TAXONOMY;
  }
  if (normalized.startsWith('rrb-ntpc') || normalized.startsWith('ntpc-')) {
    if (normalized.includes('grad') && normalized.includes('cbt1')) return TAXONOMY_REGISTRY['rrb-ntpc-grad-cbt1'];
    if (normalized.includes('grad') && normalized.includes('cbt2')) return TAXONOMY_REGISTRY['rrb-ntpc-grad-cbt2'];
    if (normalized.includes('ug') && normalized.includes('cbt1')) return TAXONOMY_REGISTRY['rrb-ntpc-ug-cbt1'];
    if (normalized.includes('ug') && normalized.includes('cbt2')) return TAXONOMY_REGISTRY['rrb-ntpc-ug-cbt2'];
    return RRB_NTPC_TAXONOMY;
  }

  // Specific check for GATE DA: e.g. 'gate-2024-da', 'gate-2025-da'
  if (normalized.startsWith('gate-') && (normalized.endsWith('-da') || normalized.includes('-da-'))) {
    return TAXONOMY_REGISTRY['gate-da'] || TAXONOMY_REGISTRY['gate'];
  }

  // Regex check for any GATE discipline: e.g. 'gate-2024-bt', 'gate-2025-ce-1', 'gate-2023-xe'
  const gateDisciplineMatch = normalized.match(/^gate(?:-\d{4})?-([a-z]{2})(?:-.*)?$/);
  if (gateDisciplineMatch) {
    const discKey = `gate-${gateDisciplineMatch[1]}`;
    if (TAXONOMY_REGISTRY[discKey]) {
      return TAXONOMY_REGISTRY[discKey];
    }
  }

  // Prefix matching with longest key first (e.g. 'gate-da' before 'gate')
  const keys = Object.keys(TAXONOMY_REGISTRY).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (normalized.startsWith(key)) {
      return TAXONOMY_REGISTRY[key];
    }
  }

  return null;
}

/**
 * Retrieve all registered exam taxonomies.
 */
export function getAllRegisteredTaxonomies(): ExamTaxonomy[] {
  return Object.values(TAXONOMY_REGISTRY);
}

/**
 * Normalize an identifier for fuzzy matching.
 */
function normalizeIdentifier(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Find the subject taxonomy matching a given section ID or section name.
 */
export function findSubjectTaxonomy(
  examTaxonomy: ExamTaxonomy,
  sectionIdentifier: string
): SubjectTaxonomy | null {
  if (!sectionIdentifier) return null;
  const targetNorm = normalizeIdentifier(sectionIdentifier);

  // Combined multi-subject banners (e.g. RRB NTPC Graduate CBT-1/2 & UG CBT-2) must never collapse onto one subject
  if (targetNorm === 'combined' || targetNorm === 'allsections' || /generalawareness.*mathematics/i.test(targetNorm)) {
    return null;
  }

  // 1. Exact match on subject ID or subject name
  for (const subject of examTaxonomy.subjects) {
    if (normalizeIdentifier(subject.id) === targetNorm || normalizeIdentifier(subject.name) === targetNorm) {
      return subject;
    }
  }

  // 2. Exact match on section alias
  for (const subject of examTaxonomy.subjects) {
    if (subject.sectionAliases) {
      for (const alias of subject.sectionAliases) {
        if (normalizeIdentifier(alias) === targetNorm) {
          return subject;
        }
      }
    }
  }

  // 3. Whole-word / token match for short aliases (<= 3 chars) vs substring for longer aliases
  const sectionWords = sectionIdentifier.toLowerCase().split(/[^a-z0-9]+/);
  for (const subject of examTaxonomy.subjects) {
    if (subject.sectionAliases) {
      for (const alias of subject.sectionAliases) {
        const aLower = alias.toLowerCase();
        if (aLower.length <= 3) {
          if (sectionWords.includes(aLower)) {
            return subject;
          }
        } else {
          const aliasNorm = normalizeIdentifier(alias);
          if (targetNorm.includes(aliasNorm) || aliasNorm.includes(targetNorm)) {
            return subject;
          }
        }
      }
    }
  }

  // Fallback prefix match (e.g. "ae_core" -> "ae", "cs_core" -> "cs", "me_core" -> "me")
  const prefixMatch = sectionIdentifier.match(/^([a-z]{2,4})[-_]/i);
  if (prefixMatch) {
    const prefix = prefixMatch[1].toLowerCase();
    for (const subject of examTaxonomy.subjects) {
      if (subject.sectionAliases?.some((a) => a.toLowerCase() === prefix)) {
        return subject;
      }
    }
  }

  // Fallback to technical_core if present in the taxonomy for engineering exams
  const techCore = examTaxonomy.subjects.find((s) => s.id === 'technical_core');
  if (techCore && (targetNorm.includes('core') || targetNorm.includes('engineering') || targetNorm.includes('partb') || targetNorm.includes('section'))) {
    return techCore;
  }

  return null;
}

/**
 * Resolve subject taxonomy and full candidate topic list for a question section,
 * including Engineering Mathematics cross-pollination for GATE and full multi-subject
 * lookup for combined sections (such as RRB NTPC Grad CBT-1/2 and UG CBT-2).
 */
export function resolveCandidateTopicsForSection(
  examTaxonomy: ExamTaxonomy,
  sectionIdentifier: string
): { subject: SubjectTaxonomy | null; candidateTopics: TopicDefinition[] } {
  const subject = findSubjectTaxonomy(examTaxonomy, sectionIdentifier);
  if (subject) {
    const candidateTopics = [...subject.topics];
    if (examTaxonomy.examId.toLowerCase().startsWith('gate') && subject.id !== 'general_aptitude') {
      const mathSubj = examTaxonomy.subjects.find((s) => s.id === 'engineering_mathematics');
      if (mathSubj && mathSubj.id !== subject.id) {
        candidateTopics.push(...mathSubj.topics);
      }
    }
    return { subject, candidateTopics };
  }

  if (examTaxonomy.examId.toLowerCase().startsWith('rrb-ntpc')) {
    return {
      subject: null,
      candidateTopics: examTaxonomy.subjects.flatMap((s) => s.topics),
    };
  }

  return { subject: null, candidateTopics: [] };
}

/**
 * Find a specific topic within a subject taxonomy.
 */
export function findTopicInSubject(
  subject: SubjectTaxonomy,
  topicId: string
): TopicDefinition | null {
  const targetNorm = normalizeIdentifier(topicId);
  for (const topic of subject.topics) {
    if (normalizeIdentifier(topic.id) === targetNorm || normalizeIdentifier(topic.name) === targetNorm) {
      return topic;
    }
  }
  return null;
}

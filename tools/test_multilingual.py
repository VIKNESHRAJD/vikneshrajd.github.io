import unittest
from unittest.mock import patch
import serve_ai
class Multilingual(unittest.TestCase):
    def test_retrieval(self):
        for q,i in [('மரபணு ஆராய்ச்சி','P2'),('கல்வி','E1'),('திறன்கள்','S1'),('மாநாடுகள்','C1'),('தொடர்பு','L1')]:
            self.assertEqual(serve_ai.retrieve(serve_ai.normalize_tamil(q))[0]['id'],i)
        self.assertEqual(len(serve_ai.retrieve(serve_ai.normalize_tamil('உங்கள் திட்டங்கள் என்ன?'))),7)
    def test_guard(self):
        with patch.object(serve_ai,'ollama') as model:
            r=serve_ai.generate('DNA துல்லியம்','',[],'test','ta')
            self.assertFalse(r['generated']);self.assertIn('உறுதிப்படுத்தப்பட்ட',r['answer']);model.assert_not_called()
    def test_prompt(self):
        with patch.object(serve_ai,'ollama',return_value={'message':{'content':'மரபணு ஆராய்ச்சி [P2]'}}) as model:
            r=serve_ai.generate('மரபணு ஆராய்ச்சி','',[],'test','ta')
            self.assertTrue(r['generated']);self.assertIn('P2',r['sources']);self.assertIn('Respond in Tamil',model.call_args.args[1]['messages'][0]['content'])
if __name__=='__main__':unittest.main()

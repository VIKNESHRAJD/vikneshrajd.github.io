#!/usr/bin/env python3
"""Offline public résumé consistency tests, standard library only."""
from pathlib import Path
import re,unittest
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.href=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if 'href' in a:self.href.append(a['href'])
class Career(unittest.TestCase):
    def setUp(self):
        self.html=(ROOT/'showcase.html').read_text();self.text=(ROOT/'showcase-resume.txt').read_text();self.js=(ROOT/'showcase.mjs').read_text();self.page=Page();self.page.feed(self.html)
    def test_education(self):
        for s in (self.html,self.text,self.js):
            for term in ('MBA Systems','Bharathidasan University','9.05','2026–2028','2025–2027','2022–2025'):self.assertIn(term,s)
            self.assertNotIn('MBA HR',s)
    def test_experience(self):
        for s in (self.html,self.text,self.js):
            for term in ('RINEX','2024','feature engineering','preprocessing'):self.assertIn(term,s)
    def test_certifications(self):
        for s in (self.html,self.text,self.js):
            for term in ('IBM','NVIDIA','HP','Power BI','RINEX'):self.assertIn(term,s)
    def test_conferences(self):
        for s in (self.html,self.text,self.js):
            for term in ('NCRACE','ICRTEM','March 2024','March 2025'):self.assertIn(term,s)
    def test_no_public_phone(self):
        for s in (self.html,self.text,self.js):self.assertIsNone(re.search(r'(?<!\d)[6-9]\d{9}(?!\d)',s))
        self.assertNotIn('tel:',self.html)
    def test_no_external_assistant(self):
        for forbidden in ('fetch(','XMLHttpRequest','/api/','localStorage','sessionStorage'):self.assertNotIn(forbidden,self.js)
    def test_source_anchors(self):
        for id_ in ('career-education','career-internship','career-skills','career-courses','career-projects','career-conferences','career-paths','print-resume'):self.assertIn(id_,self.page.ids)
        self.assertEqual(len(self.page.ids),len(set(self.page.ids)))
        for id_ in re.findall(r'"id":\s*"(career-[a-z]+)"',self.js):self.assertIn(id_,self.page.ids)
    def test_downloads(self):
        for name in ('showcase-resume.pdf','showcase-resume.txt'):self.assertIn(name,self.page.href);self.assertTrue((ROOT/name).is_file())
        self.assertTrue((ROOT/'showcase-resume.pdf').read_bytes().startswith(b'%PDF-'))
    def test_preserve_navigation(self):
        for id_ in ('work','arena','math','journal','assistant','collaborate','resume'):self.assertIn(id_,self.page.ids)
        self.assertIn('V6.4.1',(ROOT/'index.html').read_text())
    def test_professional_links(self):
        for link in ('https://github.com/VIKNESHRAJD','https://www.linkedin.com/in/vikneshraj-durairaj-80143a2b4/'):self.assertIn(link,self.page.href)
    def test_evidence_labels(self):
        for term in ('proposed','ongoing','in development','No publication DOI','certificate IDs'):self.assertIn(term,self.html)
if __name__=='__main__':unittest.main()

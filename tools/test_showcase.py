#!/usr/bin/env python3
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import unittest,re,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.refs=[];self.inputs=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag in ('a','script','link'):
            self.refs.extend(a[k] for k in ('href','src') if k in a)
        if tag=='input':self.inputs.append(a.get('id'))
class Showcase(unittest.TestCase):
    def setUp(self):
        self.s=(ROOT/'showcase.html').read_text();self.p=Page();self.p.feed(self.s)
    def test_ids(self):self.assertEqual(len(self.p.ids),len(set(self.p.ids)))
    def test_links(self):
        for link in self.p.refs:
            u=urlsplit(link)
            if u.scheme or u.netloc:continue
            p=ROOT/unquote(u.path) if u.path else ROOT/'showcase.html'
            self.assertTrue(p.is_file(),link)
            if u.fragment and p==ROOT/'showcase.html':self.assertIn(u.fragment,self.p.ids)
    def test_sections(self):
        for x in ('work','arena','math','journal','resume','assistant','collaborate','evidence-ssl','evidence-vr','evidence-aquatic','evidence-dna','evidence-datapilot'):self.assertIn(x,self.p.ids)
    def test_disclosures(self):
        for x in ('No validated accuracy','not a threat prediction','not a disease','No real animal sounds','No commands','not peer-reviewed','deterministic evidence search'):self.assertIn(x.casefold(),self.s.casefold())
    def test_public_isolation(self):
        for x in ('/api/','owner-vault.json','device-workspace.vrenc','.intelligence-private','RESEND_API_KEY','TURNSTILE_SECRET'):self.assertNotIn(x,self.s+(ROOT/'showcase.mjs').read_text())
        self.assertNotIn('fetch(',(ROOT/'showcase.mjs').read_text())
    def test_home_integration(self):self.assertGreaterEqual((ROOT/'index.html').read_text().count('href="showcase.html"'),3)
    def test_security_retained(self):
        c=(ROOT/'contact.html').read_text();self.assertIn('id="securityCheck"',c);self.assertIn('id="securityWidget"',c);self.assertIn("dataset.vrTheme = 'dark'",(ROOT/'vr-appearance.js').read_text())
    def test_publishing(self):
        for name in ('showcase.html','showcase.css','showcase.mjs','showcase-models.mjs','showcase-resume.txt','showcase-resume.pdf'):
            for script in ('tools/build_pages.py','tools/serve_ai.py'):self.assertIn(name,(ROOT/script).read_text())
        self.assertIn('https://vikneshrajd.github.io/showcase.html',(ROOT/'sitemap.xml').read_text());ET.parse(ROOT/'sitemap.xml')
    def test_resume(self):self.assertIn('MBA Systems',(ROOT/'showcase-resume.txt').read_text())
    def test_input_labels(self):
        for id_ in self.p.inputs:self.assertIn(f'for="{id_}"',self.s)
if __name__=='__main__':unittest.main()

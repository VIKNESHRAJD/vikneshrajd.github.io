import unittest
from sync_github import collect, OWNER

def repo(i,**overrides):
    return dict(id=i,name=f'repo-{i}',private=False,owner={'login':OWNER},fork=False,archived=False,pushed_at='2026-01-01T00:00:00Z',html_url=f'https://github.com/{OWNER}/repo-{i}',**overrides)
class SyncTest(unittest.TestCase):
    def test_pagination_privacy_releases(self):
        a=[repo(i) for i in range(100)];private=repo(101);private['private']=True;foreign=repo(102);foreign['owner']['login']='other';calls=[]
        def get(path):
            calls.append(path)
            if path=='/users/'+OWNER:return {'public_repos':101,'followers':4,'following':2,'private_field':'secret'}
            if '&page=1' in path and '/repos?' in path:return a
            if '/repos?' in path:return [a[0],repo(100),private,foreign]
            return [{'tag_name':'v1','published_at':'2026-01-01','html_url':f'https://github.com/{OWNER}/x/releases/tag/v1','draft':False},{'tag_name':'draft','draft':True,'published_at':'2026-01-02'}]
        d=collect(get);self.assertEqual(len(d['repos']),101);self.assertTrue(d['complete']);self.assertEqual(len(d['releases']),20);self.assertEqual(d['release_scope']['checked'],20);self.assertNotIn('private_field',d['profile']);self.assertNotIn('owner',d['repos'][0]);self.assertTrue(all(r['tag']=='v1' for r in d['releases']))
    def test_release_failure(self):
        def get(path):
            if path=='/users/'+OWNER:return {'public_repos':1,'followers':0,'following':0}
            if '/repos?' in path:return [repo(1)]
            raise OSError('offline')
        d=collect(get);self.assertEqual(len(d['repos']),1);self.assertEqual(d['release_scope']['errors'],1);self.assertEqual(d['releases'],[])
if __name__=='__main__':unittest.main()

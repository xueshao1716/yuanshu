"""Synthetic archives only: no device, keys or real APK required."""
import io
import json
import unittest
from zipfile import ZipFile

from check_android_assets import check


class AndroidAssets(unittest.TestCase):
    expected = {"index.html": b"current", "assets/app.js": b"v2"}

    def archive(self, *, remote=False, **updates):
        files = {"assets/public/" + k: v for k, v in self.expected.items()}
        files["assets/index.html"] = b"unrelated"
        files["assets/public/cordova.js"] = b"bridge"
        files["assets/capacitor.config.json"] = json.dumps({
            "appId": "com.pixinyu.app", "server": {"url": "https://example.invalid"} if remote else {}
        })
        buf = io.BytesIO()
        with ZipFile(buf, "w") as out:
            for name, body in (files | updates).items():
                if body is not None:
                    out.writestr(name, body)
        return ZipFile(buf)

    def test_capacitor_reads_public(self):
        with self.archive() as apk:
            self.assertEqual(check(apk, self.expected), 2)

    def test_matching_root_does_not_mask_wrong_public(self):
        for bad in [None, b"outdated"]:
            with self.subTest(bad=bad), self.archive(**{
                "assets/index.html": b"current", "assets/public/index.html": bad
            }) as apk:
                with self.assertRaisesRegex(ValueError, "index.html"):
                    check(apk, self.expected)

    def test_chunk_mismatch(self):
        with self.archive(**{"assets/public/assets/app.js": b"v1"}) as apk:
            with self.assertRaisesRegex(ValueError, "app.js"):
                check(apk, self.expected)

    def test_remote_url_is_not_a_local_build(self):
        with self.archive(remote=True) as apk:
            with self.assertRaisesRegex(ValueError, "server.url"):
                check(apk, self.expected)


if __name__ == "__main__":
    unittest.main()

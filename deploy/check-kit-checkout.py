"""Read-only payment-state smoke check; creates an unpaid QA checkout attempt, never charges a card."""
import json
import urllib.request
import urllib.error
from urllib.parse import urlparse,parse_qs
BASE="https://goiyrsvtcjvqiyysvsew.supabase.co/functions/v1/founders-kit-checkout"
def post(data, expected=200, query="",headers=None):
    request=urllib.request.Request(BASE+query,data=json.dumps(data).encode(),headers={"Content-Type":"application/json",**(headers or {})})
    try:
        with urllib.request.urlopen(request,timeout=60) as response:
            assert response.status==expected, "Unexpected HTTP status"
            return json.load(response)
    except urllib.error.HTTPError as e:
        if e.code!=expected:
            raise RuntimeError("Unexpected checkout HTTP status: "+str(e.code)) from None
        return json.load(e)
availability=post({"action":"availability"})
assert availability.get("secured") is True, "Private ZIP not secured"
if not availability.get("enabled"):
    post({"action":"start","resource_id":"ae5806ff-b530-402b-b95a-3c74f1c2e58b","name":"Torque QA Checkout","email":"torquelabs-qa@example.com"},503)
    post({"type":"order.paid"},403,"?webhook=1",{"webhook-id":"qa-invalid","webhook-timestamp":"0","webhook-signature":"v1,invalid"})
    print("PASS private ZIP, checkout paused until merchant approval, forged webhook rejected")
    raise SystemExit(0)
session=post({"action":"start","resource_id":"ae5806ff-b530-402b-b95a-3c74f1c2e58b","name":"Torque QA Checkout","email":"torquelabs-qa@example.com"})
url=urlparse(session["checkout_url"])
assert url.scheme=="https" and url.netloc=="buy.polar.sh"
assert parse_qs(url.query)["reference_id"]==[session["id"]]
state=post({"action":"status","id":session["id"],"token":session["token"]})
assert state=={"status":"pending"}, "Unpaid attempt must not return a download"
post({"action":"status","id":session["id"],"token":"0"*72},403)
post({"type":"order.paid"},403,"?webhook=1",{"webhook-id":"qa-invalid","webhook-timestamp":"0","webhook-signature":"v1,invalid"})
print("PASS checkout link, unpaid download blocked, incorrect token rejected, forged webhook rejected")

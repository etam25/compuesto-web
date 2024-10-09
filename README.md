# Updating the push certificate

## Create a new Certificate Request

* Open Keychain Access and choose KeyChain Access / Certificate Assistant / Request a Certificate From a Certificate Authority

* Save the file to disk

## Create the new Certificate

* Go to https://developer.apple.com

* Click Account and sign in if needed

* Under "Program Resources", click "Certificates"

* You are only allowed 2 PUSH certificates, so if you have two, delete the expired one

* Click (+) next to Certificates and choose type "Apple Push Notification service SSL (Sandbox & Production)"

* Upload the file from the previous step (`CertificateSigningRequest.certSigningRequest`)

* Download the `aps.cer` to disk

## Get it ready for your app

* Convert it to a PEM

```
openssl x509 -inform DER -in aps.cer -out certificate.pem
```

* base64-encode it

```
base64 -i certificate.pem -o certificate.b64
```

* Update your app. copy the contents of `certificate.b64` to the `lambda/controllers/Strava.js` file

* Commit the code and push to main. Netlify should deploy the changes automatically
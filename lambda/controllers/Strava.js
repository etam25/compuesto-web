"use strict";
const MongoClient = require("mongodb").MongoClient;
const apn = require("apn");

const https = require("https");
const { respondWith } = require("swambda/src/utils");

const stravaApplicationClientId = 41255;
const stravaApplicationClientSecret = "f2817ee2004912c1a4977dbfa77ab3e3ff7970a3";
const stravaCallbackHost = "fehguy.eatbacon.org";
const stravaCallbackChallenge = `compuesto-strava-subcribe-${stravaCallbackHost}`;
const mongodbPassword = "Ayv1ZXqWMGQkvb8T";
const mongoDbConnectUri = `mongodb+srv://compuesto:${mongodbPassword}@cluster0.vceovry.mongodb.net/?retryWrites=true`
const appBundleIdentifier = "com.elodietam.compuesto-app.compuesto";
const apnsP8KeyB64Encoded = "LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk1JR1RBZ0VBTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEJIa3dkd0lCQVFRZ2Nsa1ZlS2FzQ0o1ekdsbTMKcnNwTE91MW5BT3lhSGppWHBCVDBVTWoyTHRpZ0NnWUlLb1pJemowREFRZWhSQU5DQUFUOFNXYXNScTdkOTJzdwpkYmpPTVdicW5xT2dZSGwySzlRSzVJVGN4dnVTUEwvM3lTdVdya25YK3BZaVY5ZEhnYXQ2dXdodno1OGpCVlRXCjBvTU14andXCi0tLS0tRU5EIFBSSVZBVEUgS0VZLS0tLS0="
const apnsDevelopmentCertData = Buffer.from(apnsP8KeyB64Encoded, "base64").toString("utf8");

var apnOptions = {
    token: {
        key: apnsDevelopmentCertData,
        keyId: "LX3Q622P2K",
        teamId: "9A4B8K3YLB"
    },
    production: true
};

var apnProvider = new apn.Provider(apnOptions);

const mongoClient = new MongoClient(mongoDbConnectUri);
const clientPromise = mongoClient.connect();


var respondTo = (status, entity) => {
    return new Promise((resolve, _) => {
        respondWith(resolve, status, entity);
    })
}

// responds to the Strava callback challenge
exports.stravaChallenge = async (args) => {
    console.log("stravaChallenge")
    const mode = args["hub.mode"];
    const challenge = args["hub.challenge"];
    const verifyToken = args["hub.verify_token"];

    console.log(mode, challenge, verifyToken);

    if (typeof mode === "undefined" || typeof challenge === "undefined" || typeof verifyToken === "undefined") {
        return respondTo(400, {
            message: "invalid arguments"
        });
    }

    if (verifyToken !== stravaCallbackChallenge) {
        return respondTo(400, {
            message: "invalid challenge"
        });
    }

    console.log(mode, challenge, verifyToken)

    const responseBody = {
        "hub.challenge": challenge
    }
    console.log(responseBody);
    return respondTo(200, responseBody);
}


exports.receiveActivityEvent = async (args) => {
    console.log("receiveActivityEvent")
    const body = args.body;
    console.log(body)
    let objectType = body.object_type;

    if (typeof objectType === "undefined" || objectType !== "activity") {
        return respondTo(404, {
            message: "Wrong object type"
        })    
    }
    const athleteId = body.owner_id;
    const activityId = body.object_id;
    const mode = body.aspect_type;

    const db = (await clientPromise).db("compuesto")
    const collection = db.collection("devices");
    const tokens = await collection.find({athleteId: athleteId}).limit(10).toArray();

    var invalidTokens = [];
    for (let i = 0; i < tokens.length; i++) {
        const item = tokens[i];
        let deviceToken = item.deviceToken;
        console.log(`matched athlete with deviceToken ${deviceToken}`)
        const status = await sendPush(deviceToken, activityId, mode)
        if (status !== 200) {
            invalidTokens.push(deviceToken)
        }
        console.log(`sent push to ${athleteId}`)
    }
    try {
        if (invalidTokens.length > 0) {
            console.log(`failed tokens: ${invalidTokens}`)
        }
        for (let i = 0; i < invalidTokens.length; i++) {
            const invalidToken = invalidTokens[i]
            await collection.deleteMany({deviceToken: invalidToken})
            console.log(`deleted invalid token ${invalidToken}`)
        }

        return respondTo(200, {
            message: "Pushes received"
        });
    }
    catch (e) {
        console.log(e)
        return respondTo(500, {
        message: "Something went wrong"
        })
    }
}

// sends a push notification to the device for a single activity
var sendPush = async (deviceToken, activityId, mode) => {
    console.log(`send push to ${deviceToken}`)
    if (typeof deviceToken === "undefined") {
        return
    }

    let payload = {
        activityId: activityId,
        mode: mode
    };

    var notification = new apn.Notification();
    let topic = appBundleIdentifier;
    notification.topic = topic;
    notification.expire = 0;
    notification.payload = payload;
    notification.contentAvailable = 1;
    notification.pushType = "background";
    notification.priority = 5

    const result = await apnProvider.send(notification, deviceToken)
    console.log(JSON.stringify(result, null, 2));
    const failed = result.failed
    if (failed.length === 1) {
        return failed[0].status
    }
    return 200
}

// returns existing webhook subscriptions
exports.getWebhooks = (args) => {
    return new Promise((resolve, reject) => {
        console.log("getWebhooks");

        const options = {
            hostname: 'www.strava.com',
            port: 443,
            path: `/api/v3/push_subscriptions?client_id=${stravaApplicationClientId}&client_secret=${stravaApplicationClientSecret}`,
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        }

        var responseBody = "";

        let req = https
            .request(options, resp => {
                resp.setEncoding('utf8');
                resp.on('data', (chunk) => {
                    console.log(`BODY: ${chunk}`);
                    responseBody += chunk;
                });
                resp.on('end', () => {
                    let obj = JSON.parse(responseBody);
                    let subscriptions = [];
                    if (Array.isArray(obj)) {
                        obj.forEach((sub) => {
                            let subscriptionInfo = {
                                "subscriptionId": sub.id,
                                "callbackUri": sub.callback_url
                            };
                            subscriptions.push(subscriptionInfo);
                        })
                    }
                    respondWith(resolve, resp.statusCode, subscriptions);
                });
                resp.on('error', (e) => {
                    console.log(e);
                    respondWith(reject, 400, e);
                })
            });
        req.on('error', (e) => {
            console.log(e);
        });
        req.end();
    });
}

// registers the host for Strava callbacks
exports.enableSubscriptionsForClient = (args) => {
    return new Promise((resolve, reject) => {
        let stravaSubscriptionRequest = {
            client_id: stravaApplicationClientId,
            client_secret: stravaApplicationClientSecret,
            callback_url: `https://${stravaCallbackHost}/.netlify/functions/main/stravaWebhook`,
            verify_token: stravaCallbackChallenge
        }

        let data = JSON.stringify(stravaSubscriptionRequest);

        console.log(data);

        const options = {
            hostname: 'www.strava.com',
            port: 443,
            path: '/api/v3/push_subscriptions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        }

        var responseBody = "";

        let req = https
            .request(options, resp => {
                resp.setEncoding('utf8');
                resp.on('data', (chunk) => {
                    responseBody += chunk;
                });
                resp.on('end', () => {
                    console.log('No more data in response.');
                    console.log('BODY: ' + responseBody);
                    let obj = JSON.parse(responseBody);
                    let response = {
                        "subscriptionId": obj.id
                    }

                    respondWith(resolve, resp.statusCode, response);
                });
                resp.on('error', (e) => {
                    console.log(e);
                    respondWith(reject, 400, e);
                })
            });
        req.on('error', (e) => {
            console.log(e);
        });
        req.write(data);
        req.end();
    })
}

// registers a client to receive APN evens
exports.subscriptionRequest = async (args) => {
    console.log("subscriptionRequest")
    const body = args.body

    let athleteId = body.athleteId;
    let deviceToken = body.deviceToken;
    let environment = body.environment;
    let version = body.applicationVersion;

    const db = (await clientPromise).db("compuesto")
    const collection = db.collection("devices");
    var deletionDate = new Date();
    deletionDate.setMinutes(deletionDate.getMinutes() - 1);
    const deletionResult = await collection.deleteMany({
        deviceToken: deviceToken,
        createdAt: { "$lt": deletionDate }
    })

    console.log(`deleted ${deletionResult.deletedCount} old notification records`);

    const doc = {
        athleteId: athleteId,
        deviceToken: deviceToken,
        environment: environment,
        applicationVersion: version,
        createdAt: new Date()
    };
    console.log("device subscription information");
    console.log(doc);

    const insertionResult = await collection.insertOne(doc)

    console.log(`created notification record with id ${insertionResult.insertedId} successfully`);
    console.log("device has been registered");
    return respondTo(200, {
        message: "device registered"
    });
}

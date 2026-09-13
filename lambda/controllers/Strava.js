"use strict";
const MongoClient = require("mongodb").MongoClient;
const apn = require("apn");

const https = require("https");
const { respondWith } = require("swambda/src/utils");

const stravaApplicationClientId = 41255;
const stravaApplicationClientSecret = "f2817ee2004912c1a4977dbfa77ab3e3ff7970a3";
const stravaCallbackHost = "app.elodietam.com";
const stravaCallbackChallenge = `compuesto-strava-subcribe-${stravaCallbackHost}`;
const mongodbPassword = "Ayv1ZXqWMGQkvb8T";
const mongoDbConnectUri = `mongodb+srv://compuesto:${mongodbPassword}@cluster0.vceovry.mongodb.net/?retryWrites=true`
const appBundleIdentifier = "com.elodietam.compuesto-app.compuesto";
const apnsP8KeyB64Encoded = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUhFVENDQmZtZ0F3SUJBZ0lRWlhNZmxTUFBGTUorL29TUjZlc0FrVEFOQmdrcWhraUc5dzBCQVFzRkFEQjEKTVVRd1FnWURWUVFERER0QmNIQnNaU0JYYjNKc1pIZHBaR1VnUkdWMlpXeHZjR1Z5SUZKbGJHRjBhVzl1Y3lCRApaWEowYVdacFkyRjBhVzl1SUVGMWRHaHZjbWwwZVRFTE1Ba0dBMVVFQ3d3Q1J6UXhFekFSQmdOVkJBb01Da0Z3CmNHeGxJRWx1WXk0eEN6QUpCZ05WQkFZVEFsVlRNQjRYRFRJMk1Ea3hNekF3TXpnMU5Wb1hEVEkzTVRBeE16QXcKTXpnMU5Gb3dnYk14TlRBekJnb0praWFKay9Jc1pBRUJEQ1ZqYjIwdVpXeHZaR2xsZEdGdExtTnZiWEIxWlhOMApieTFoY0hBdVkyOXRjSFZsYzNSdk1VTXdRUVlEVlFRREREcEJjSEJzWlNCUWRYTm9JRk5sY25acFkyVnpPaUJqCmIyMHVaV3h2WkdsbGRHRnRMbU52YlhCMVpYTjBieTFoY0hBdVkyOXRjSFZsYzNSdk1STXdFUVlEVlFRTERBbzUKUVRSQ09Fc3pXVXhDTVJNd0VRWURWUVFLREFwRmJHOWthV1VnVkdGdE1Rc3dDUVlEVlFRR0V3SlZVekNDQVNJdwpEUVlKS29aSWh2Y05BUUVCQlFBRGdnRVBBRENDQVFvQ2dnRUJBT0l5eE43eTgzWkIvelM4M0xLbGxMYzJoVWo1ClluRXRUby80UkNRQmkzMUUzbDIyQ2V2ZXZ2Zjd1SzVXR0JhR2NaWnR3akZ4dnhGL0tWN3M1VkFjek5yMzFFRDYKZk82SGF5dzhsZU1rZ3pWSWlXRjZpeTZYZFc2a0M1QmlXVDNFbm5ncWRzMWZoMnJYY1ZCWWxVUU1tY2Q3a3JhTwpOL3pwMi9uTTZrTnpObHBGUzRCMEwrQ0xzSldCSFQzS3FQeDVXOFVxUFpZcXR3Tkhtc3JIdkdyUUNHTTY0emhJCnUwK0NGaDhSVmJ5VDJGK0J2N0ZUbGxFMzNqenY4RjFjS1lFQzU3am14K3BtbHl5YWV5OE1PV2NaZnNuZ3g0cVEKMnBQM1VZVHlabGZBRGQ1Zm9xTkdPemtvRnd3WUg1a09GQ3dvSllZZU8vTzN2aGtBRE1JcFUzdE9NVDBDQXdFQQpBYU9DQTF3d2dnTllNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVVXOW42SGVlYUdndWptWFlpClVJWStrY2hiZDZnd2NBWUlLd1lCQlFVSEFRRUVaREJpTUMwR0NDc0dBUVVGQnpBQ2hpRm9kSFJ3T2k4dlkyVnkKZEhNdVlYQndiR1V1WTI5dEwzZDNaSEpuTkM1a1pYSXdNUVlJS3dZQkJRVUhNQUdHSldoMGRIQTZMeTl2WTNOdwpMbUZ3Y0d4bExtTnZiUzl2WTNOd01ETXRkM2RrY21jME1ERXdnZ0VkQmdOVkhTQUVnZ0VVTUlJQkVEQ0NBUXdHCkNTcUdTSWIzWTJRRkFUQ0IvakNCd3dZSUt3WUJCUVVIQWdJd2diWU1nYk5TWld4cFlXNWpaU0J2YmlCMGFHbHoKSUdObGNuUnBabWxqWVhSbElHSjVJR0Z1ZVNCd1lYSjBlU0JoYzNOMWJXVnpJR0ZqWTJWd2RHRnVZMlVnYjJZZwpkR2hsSUhSb1pXNGdZWEJ3YkdsallXSnNaU0J6ZEdGdVpHRnlaQ0IwWlhKdGN5QmhibVFnWTI5dVpHbDBhVzl1CmN5QnZaaUIxYzJVc0lHTmxjblJwWm1sallYUmxJSEJ2YkdsamVTQmhibVFnWTJWeWRHbG1hV05oZEdsdmJpQncKY21GamRHbGpaU0J6ZEdGMFpXMWxiblJ6TGpBMkJnZ3JCZ0VGQlFjQ0FSWXFhSFIwY0hNNkx5OTNkM2N1WVhCdwpiR1V1WTI5dEwyTmxjblJwWm1sallYUmxZWFYwYUc5eWFYUjVNQk1HQTFVZEpRUU1NQW9HQ0NzR0FRVUZCd01DCk1ESUdBMVVkSHdRck1Da3dKNkFsb0NPR0lXaDBkSEE2THk5amNtd3VZWEJ3YkdVdVkyOXRMM2QzWkhKbk5DMHgKTG1OeWJEQWRCZ05WSFE0RUZnUVUxVUd2RVpSWkFLSnh2c1F5NnI5WGRYSlR0SFV3RGdZRFZSMFBBUUgvQkFRRApBZ2VBTUlIM0Jnb3Foa2lHOTJOa0JnTUdCSUhvTUlIbERDVmpiMjB1Wld4dlpHbGxkR0Z0TG1OdmJYQjFaWE4wCmJ5MWhjSEF1WTI5dGNIVmxjM1J2TUFjTUJYUnZjR2xqRENwamIyMHVaV3h2WkdsbGRHRnRMbU52YlhCMVpYTjAKYnkxaGNIQXVZMjl0Y0hWbGMzUnZMblp2YVhBd0Jnd0VkbTlwY0F3eVkyOXRMbVZzYjJScFpYUmhiUzVqYjIxdwpkV1Z6ZEc4dFlYQndMbU52YlhCMVpYTjBieTVqYjIxd2JHbGpZWFJwYjI0d0Rnd01ZMjl0Y0d4cFkyRjBhVzl1CkRDNWpiMjB1Wld4dlpHbGxkR0Z0TG1OdmJYQjFaWE4wYnkxaGNIQXVZMjl0Y0hWbGMzUnZMblp2YVhBdGNIUjAKTUFzTUNTNTJiMmx3TFhCMGREQVFCZ29xaGtpRzkyTmtCZ01CQkFJRkFEQVFCZ29xaGtpRzkyTmtCZ01DQkFJRgpBREFOQmdrcWhraUc5dzBCQVFzRkFBT0NBUUVBUVVwVlNtZ0Z5VysrTVJxYXEyM0I3MFlmMVVrTEhhWWNIQkd2CmJycUhnbHNoM0lvUGU1TDRXeWFTK2hKSjl4eFh0ZTJWTEgyUm9HNGViMWJxSEtxQUtqQXdzWTlZWk5WeVhMZWUKU1FGL1VxcDFIYlFDSFpSMUgrODVTSEVua01jMXRNV1NVNkVkbGhUSmg3aS9jb1I2Y1B1ZzRYZ2UxRWJlYXpWVQpmUkFpeGlpSGZ4OWcycFFqaWFjM21jMTcxcGptMUNJbWRRekdvNW9lMllENWUzcXlmZ3NQaFo4UjJ6ZDJ5MVNCCkdaSU9JajNhbHUyWmpIajZROUVyUWFGdXgraExIcS9udWZ3bWdsY3JZMktCenJ3MEdXV2RBN3RNODNWQ25Rby8KV3M4QWFPZDl3OVZ0b05FNDRhcDdRNDRHZVROUE9ENENJVTBxR1RSaWl2VHBkdkNncEE9PQotLS0tLUVORCBDRVJUSUZJQ0FURS0tLS0tCg=="
const apnsDevelopmentCertData = Buffer.from(apnsP8KeyB64Encoded, "base64").toString("utf8");

var apnOptions = {
    token: {
        key: apnsDevelopmentCertData,
        keyId: "X36ZLTN8CT",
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
            callback_url: `https://${stravaCallbackHost}/api/v1/stravaWebhook`,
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

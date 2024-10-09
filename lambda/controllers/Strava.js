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
const apnsP8KeyB64Encoded = "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUhFVENDQmZtZ0F3SUJBZ0lRQmI3bUJJVzZ0L3h5VFdmb1prZEtmekFOQmdrcWhraUc5dzBCQVFzRkFEQjEKTVVRd1FnWURWUVFERER0QmNIQnNaU0JYYjNKc1pIZHBaR1VnUkdWMlpXeHZjR1Z5SUZKbGJHRjBhVzl1Y3lCRApaWEowYVdacFkyRjBhVzl1SUVGMWRHaHZjbWwwZVRFTE1Ba0dBMVVFQ3d3Q1J6UXhFekFSQmdOVkJBb01Da0Z3CmNHeGxJRWx1WXk0eEN6QUpCZ05WQkFZVEFsVlRNQjRYRFRJME1UQXdPVEF6TURjd00xb1hEVEkxTVRFd09EQXoKTURjd01sb3dnYk14TlRBekJnb0praWFKay9Jc1pBRUJEQ1ZqYjIwdVpXeHZaR2xsZEdGdExtTnZiWEIxWlhOMApieTFoY0hBdVkyOXRjSFZsYzNSdk1VTXdRUVlEVlFRREREcEJjSEJzWlNCUWRYTm9JRk5sY25acFkyVnpPaUJqCmIyMHVaV3h2WkdsbGRHRnRMbU52YlhCMVpYTjBieTFoY0hBdVkyOXRjSFZsYzNSdk1STXdFUVlEVlFRTERBbzUKUVRSQ09Fc3pXVXhDTVJNd0VRWURWUVFLREFwRmJHOWthV1VnVkdGdE1Rc3dDUVlEVlFRR0V3SlZVekNDQVNJdwpEUVlKS29aSWh2Y05BUUVCQlFBRGdnRVBBRENDQVFvQ2dnRUJBTjdLS0tQYmthS1J4NmY1cVh6ajNxcnlWSnR2CmJBNnMrK2drMWZSRUNldkYraFFnZTVFTjB3Uk1seVBkUEE4SWgwNDgrbjc4eTE4T0h3V09HbzhmNytHWjF2TUsKREhVRGV5d1BEQ1BoaXY1MXFEbjZ5WTFhdUwvTVFVMXEwcTJqcU01V2VLd2ZWbnplRFBCc2VyRktFOVhSaERwKwpuamg5UlRXOEJSeUlhNUJEaU1ZS3BYemhRNVpCWTN0UkFLWG0wdDByTXVML3JhNUtCQ25sR3VUWlQwaThtd2ZvCnloSjlXLy9nSEJLNERxRlIzcGhSb05HMjB5QlF3UkdmaUpsWmcxVzU0MWwxeXhYT3RmYmdxRXZIOEcvbzVDRnUKQStDNm9YQm1jWHUzNGNtdnhNa1RtS2YrS1BDNS9hWUxGK2xJNkx0TVlDaGp2Z1BtQXJ5WFJNL0t6b01DQXdFQQpBYU9DQTF3d2dnTllNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVVXOW42SGVlYUdndWptWFlpClVJWStrY2hiZDZnd2NBWUlLd1lCQlFVSEFRRUVaREJpTUMwR0NDc0dBUVVGQnpBQ2hpRm9kSFJ3T2k4dlkyVnkKZEhNdVlYQndiR1V1WTI5dEwzZDNaSEpuTkM1a1pYSXdNUVlJS3dZQkJRVUhNQUdHSldoMGRIQTZMeTl2WTNOdwpMbUZ3Y0d4bExtTnZiUzl2WTNOd01ETXRkM2RrY21jME1ERXdnZ0VkQmdOVkhTQUVnZ0VVTUlJQkVEQ0NBUXdHCkNTcUdTSWIzWTJRRkFUQ0IvakNCd3dZSUt3WUJCUVVIQWdJd2diWU1nYk5TWld4cFlXNWpaU0J2YmlCMGFHbHoKSUdObGNuUnBabWxqWVhSbElHSjVJR0Z1ZVNCd1lYSjBlU0JoYzNOMWJXVnpJR0ZqWTJWd2RHRnVZMlVnYjJZZwpkR2hsSUhSb1pXNGdZWEJ3YkdsallXSnNaU0J6ZEdGdVpHRnlaQ0IwWlhKdGN5QmhibVFnWTI5dVpHbDBhVzl1CmN5QnZaaUIxYzJVc0lHTmxjblJwWm1sallYUmxJSEJ2YkdsamVTQmhibVFnWTJWeWRHbG1hV05oZEdsdmJpQncKY21GamRHbGpaU0J6ZEdGMFpXMWxiblJ6TGpBMkJnZ3JCZ0VGQlFjQ0FSWXFhSFIwY0hNNkx5OTNkM2N1WVhCdwpiR1V1WTI5dEwyTmxjblJwWm1sallYUmxZWFYwYUc5eWFYUjVNQk1HQTFVZEpRUU1NQW9HQ0NzR0FRVUZCd01DCk1ESUdBMVVkSHdRck1Da3dKNkFsb0NPR0lXaDBkSEE2THk5amNtd3VZWEJ3YkdVdVkyOXRMM2QzWkhKbk5DMHgKTG1OeWJEQWRCZ05WSFE0RUZnUVVXVTkzdDRmRUYwczc3ZVZMZ3h6ZXJoVWpFbzh3RGdZRFZSMFBBUUgvQkFRRApBZ2VBTUlIM0Jnb3Foa2lHOTJOa0JnTUdCSUhvTUlIbERDVmpiMjB1Wld4dlpHbGxkR0Z0TG1OdmJYQjFaWE4wCmJ5MWhjSEF1WTI5dGNIVmxjM1J2TUFjTUJYUnZjR2xqRENwamIyMHVaV3h2WkdsbGRHRnRMbU52YlhCMVpYTjAKYnkxaGNIQXVZMjl0Y0hWbGMzUnZMblp2YVhBd0Jnd0VkbTlwY0F3eVkyOXRMbVZzYjJScFpYUmhiUzVqYjIxdwpkV1Z6ZEc4dFlYQndMbU52YlhCMVpYTjBieTVqYjIxd2JHbGpZWFJwYjI0d0Rnd01ZMjl0Y0d4cFkyRjBhVzl1CkRDNWpiMjB1Wld4dlpHbGxkR0Z0TG1OdmJYQjFaWE4wYnkxaGNIQXVZMjl0Y0hWbGMzUnZMblp2YVhBdGNIUjAKTUFzTUNTNTJiMmx3TFhCMGREQVFCZ29xaGtpRzkyTmtCZ01CQkFJRkFEQVFCZ29xaGtpRzkyTmtCZ01DQkFJRgpBREFOQmdrcWhraUc5dzBCQVFzRkFBT0NBUUVBd2pOQWpFd2Zpck9BV0I1dVN3N3F2Zjc4STVoVFp4R2luRXBvCjY1ckNWZmpGWVU4K2tPL05DNU1peEhyRlNaZUtsdEpXVjFsZnFoVlRuWHJzWDBNb2xiZGNDaUJCOTIrWG5Nc2YKbmUvbzNnejVKL2tJZHJkSUJNK1hCK2hVZzBkSlJnVlRDM3BLYi9JeTdMNVRjZlcwUVRUSEIvbElBVVd4TFp1QQpjZXNhbXNnaDBZUit4NXRDRWpuM2s4d1ZFWTRpYVBNaWVmeDlnT2hWdFNGTFc1RW5ESVdpOTlCSUlXd2huTG92CkhjVmhxdk9TNC9CYVJ4Z1FwcU9TU3BsbGN6WngvN3RTSVhLUWtKZnJsa1hkaHZTWE1JQ1NFL1JsU2xXUmQ1Q3AKQlc0VGlLd3dUdDdXVG1FZkhJdmdKcHl1UDRGd2MzYjZsKzJ5Wis2b1BaTXNqRDNYVkE9PQotLS0tLUVORCBDRVJUSUZJQ0FURS0tLS0tCg=="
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

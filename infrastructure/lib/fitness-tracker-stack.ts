import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

interface FitnessTrackerStackProps extends cdk.StackProps {
  stage: string;
}

export class FitnessTrackerStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: FitnessTrackerStackProps) {
    super(scope, id, props);

    const { stage } = props;

    // S3 Bucket for Frontend
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      bucketName: `fitness-tracker-frontend-${stage}-${this.account}`,
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'error.html',
      publicReadAccess: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: stage !== 'prod',
    });

    // CloudFront Distribution
    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD_OPTIONS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
      ],
    });

    // DynamoDB Tables
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: `fitness-tracker-users-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
      pointInTimeRecovery: stage === 'prod',
    });

    const workoutsTable = new dynamodb.Table(this, 'WorkoutsTable', {
      tableName: `fitness-tracker-workouts-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'created_at', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
      pointInTimeRecovery: stage === 'prod',
    });

    // Add GSI for user queries
    workoutsTable.addGlobalSecondaryIndex({
      indexName: 'user-index',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'created_at', type: dynamodb.AttributeType.STRING },
    });

    const nutritionTable = new dynamodb.Table(this, 'NutritionTable', {
      tableName: `fitness-tracker-nutrition-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'created_at', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    nutritionTable.addGlobalSecondaryIndex({
      indexName: 'user-index',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'created_at', type: dynamodb.AttributeType.STRING },
    });

    const sleepTable = new dynamodb.Table(this, 'SleepTable', {
      tableName: `fitness-tracker-sleep-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    sleepTable.addGlobalSecondaryIndex({
      indexName: 'user-index',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
    });

    const moodTable = new dynamodb.Table(this, 'MoodTable', {
      tableName: `fitness-tracker-mood-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    moodTable.addGlobalSecondaryIndex({
      indexName: 'user-index',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
    });

    const goalsTable = new dynamodb.Table(this, 'GoalsTable', {
      tableName: `fitness-tracker-goals-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    goalsTable.addGlobalSecondaryIndex({
      indexName: 'user-index',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
    });

    const bodyMetricsTable = new dynamodb.Table(this, 'BodyMetricsTable', {
      tableName: `fitness-tracker-body-metrics-${stage}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    bodyMetricsTable.addGlobalSecondaryIndex({
      indexName: 'user-index',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'date', type: dynamodb.AttributeType.STRING },
    });

    // IAM Role for Lambda
    const lambdaRole = new iam.Role(this, 'LambdaRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    // Grant Lambda permissions to DynamoDB tables
    const tables = [usersTable, workoutsTable, nutritionTable, sleepTable, moodTable, goalsTable, bodyMetricsTable];
    tables.forEach(table => {
      table.grantReadWriteData(lambdaRole);
    });

    // Lambda Function for API
    const apiLambda = new lambda.Function(this, 'ApiLambda', {
      functionName: `fitness-tracker-api-${stage}`,
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: 'app.lambda_handler.handler',
      code: lambda.Code.fromAsset('../backend'),
      role: lambdaRole,
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      environment: {
        STAGE: stage,
        USERS_TABLE: usersTable.tableName,
        WORKOUTS_TABLE: workoutsTable.tableName,
        NUTRITION_TABLE: nutritionTable.tableName,
        SLEEP_TABLE: sleepTable.tableName,
        MOOD_TABLE: moodTable.tableName,
        GOALS_TABLE: goalsTable.tableName,
        BODY_METRICS_TABLE: bodyMetricsTable.tableName,
        CORS_ORIGINS: `https://${distribution.distributionDomainName}`,
      },
    });

    // API Gateway
    const api = new apigateway.LambdaRestApi(this, 'Api', {
      restApiName: `fitness-tracker-api-${stage}`,
      handler: apiLambda,
      proxy: false,
      defaultCorsPreflightOptions: {
        allowOrigins: [`https://${distribution.distributionDomainName}`],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // Add API Gateway routes
    const apiResource = api.root.addResource('{proxy+}');
    apiResource.addMethod('ANY', new apigateway.LambdaIntegration(apiLambda));
    api.root.addMethod('ANY', new apigateway.LambdaIntegration(apiLambda));

    // Lambda Function for NextAuth (Next.js Server)
    const nextAuthLambda = new lambda.Function(this, 'NextAuthLambda', {
      functionName: `fitness-tracker-nextauth-${stage}`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'server.handler',
      code: lambda.Code.fromAsset('../', {
        exclude: ['node_modules', '.next', 'backend', 'infrastructure', '__tests__', 'e2e', 'playwright-report'],
      }),
      timeout: cdk.Duration.seconds(30),
      memorySize: 1024,
      environment: {
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'your-nextauth-secret', // Use environment variable
        NEXTAUTH_URL: `https://${distribution.distributionDomainName}`,
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || 'your-google-client-id', // Use environment variable
        GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || 'your-google-client-secret', // Use environment variable
        NEXT_PUBLIC_API_URL: api.url,
      },
    });

    // API Gateway for NextAuth
    const authApi = new apigateway.LambdaRestApi(this, 'AuthApi', {
      restApiName: `fitness-tracker-auth-${stage}`,
      handler: nextAuthLambda,
      proxy: false,
      defaultCorsPreflightOptions: {
        allowOrigins: [`https://${distribution.distributionDomainName}`],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // Add NextAuth routes
    const authResource = authApi.root.addResource('api').addResource('auth');
    authResource.addResource('{proxy+}').addMethod('ANY', new apigateway.LambdaIntegration(nextAuthLambda));
    authResource.addMethod('ANY', new apigateway.LambdaIntegration(nextAuthLambda));

    // Outputs
    new cdk.CfnOutput(this, 'WebsiteBucketName', {
      value: websiteBucket.bucketName,
      description: 'S3 bucket name for frontend',
    });

    new cdk.CfnOutput(this, 'CloudFrontDistributionId', {
      value: distribution.distributionId,
      description: 'CloudFront distribution ID',
    });

    new cdk.CfnOutput(this, 'CloudFrontUrl', {
      value: `https://${distribution.distributionDomainName}`,
      description: 'CloudFront distribution URL',
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: `${api.url}`,
      description: 'API endpoint for frontend configuration',
    });
  }
}
